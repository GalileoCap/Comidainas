//! The server stays under 50 MB of RAM (A45) while more devices than it serves at once send it
//! the largest bodies it takes and read the plan back. It runs the built binary and samples its
//! resident memory with `ps` while the load lasts.

use std::error::Error;
use std::io::{BufRead, BufReader, Read, Write};
use std::net::TcpStream;
use std::process::{Child, Command, Stdio};
use std::sync::Arc;
use std::sync::atomic::{AtomicBool, Ordering};
use std::thread;
use std::time::Duration;

use comidainas_server::core::{MAX_BODY, MAX_REQUESTS};
use serde_json::{Value, json};

type Tried<T> = Result<T, Box<dyn Error + Send + Sync>>;

/// The ceiling the owner set, in KiB as `ps` reports it.
const CEILING_KIB: u64 = 50 * 1024;
/// Twice the requests the server serves at once, so some wait their turn.
const DEVICES: usize = 2 * MAX_REQUESTS;
const ROUNDS: usize = 3;
const VALUE_BYTES: usize = 1000;
const SAMPLE_EVERY: Duration = Duration::from_millis(10);
/// A request that takes longer has hung, and the test fails instead of waiting.
const ANSWER_WITHIN: Duration = Duration::from_secs(5);

/// The server process, stopped when the test ends however it ends.
struct Server(Child);

impl Drop for Server {
    fn drop(&mut self) {
        // The process may have exited already, and then there is nothing to stop.
        let _ = self.0.kill();
        let _ = self.0.wait();
    }
}

fn start() -> Tried<(Server, String)> {
    let db = format!("{}/load.db", env!("CARGO_TARGET_TMPDIR"));
    for stale in [db.clone(), format!("{db}-wal"), format!("{db}-shm")] {
        // A database left by an earlier run would make this one measure a bigger plan.
        let _ = std::fs::remove_file(stale);
    }
    let mut child = Command::new(env!("CARGO_BIN_EXE_comidainas-server"))
        .env("COMIDAINAS_PORT", "0")
        .env("COMIDAINAS_DB", &db)
        .stdout(Stdio::piped())
        .spawn()?;
    let stdout = child.stdout.take().ok_or("no stdout")?;
    let server = Server(child);
    let mut line = String::new();
    BufReader::new(stdout).read_line(&mut line)?;
    let addr = line
        .split("listening on ")
        .nth(1)
        .and_then(|rest| rest.split(',').next())
        .ok_or_else(|| format!("no address in {line:?}"))?;
    Ok((server, addr.to_owned()))
}

fn post(addr: &str, path: &str, token: Option<&str>, body: &str) -> Tried<(u16, Value)> {
    let mut stream = TcpStream::connect(addr)?;
    stream.set_read_timeout(Some(ANSWER_WITHIN))?;
    let auth = token.map_or(String::new(), |t| format!("Authorization: Bearer {t}\r\n"));
    write!(
        stream,
        "POST {path} HTTP/1.1\r\nHost: {addr}\r\n{auth}Content-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",
        body.len()
    )?;
    let mut answer = String::new();
    stream.read_to_string(&mut answer)?;
    let (head, rest) = answer.split_once("\r\n\r\n").ok_or("no head")?;
    let status = head.split(' ').nth(1).ok_or("no status")?.parse()?;
    let value = if rest.is_empty() {
        Value::Null
    } else {
        serde_json::from_str(rest)?
    };
    Ok((status, value))
}

/// A `/sync` body just under the largest the server takes, of records of `device`.
fn full_body(device: usize) -> String {
    let value = "x".repeat(VALUE_BYTES);
    let count = MAX_BODY / (VALUE_BYTES + 100);
    let changes: Vec<Value> = (0..count)
        .map(|i| {
            json!({
                "key": format!("recipes/r{device}.{i}"),
                "value": value,
                "deleted": false,
                "stamp": format!("1797500000000.{i:06}.d{device}"),
            })
        })
        .collect();
    json!({ "since": 0, "changes": changes }).to_string()
}

/// Effects: runs `ps`.
fn resident_kib(pid: u32) -> Tried<u64> {
    let out = Command::new("ps")
        .args(["-o", "rss=", "-p", &pid.to_string()])
        .output()?;
    Ok(String::from_utf8(out.stdout)?.trim().parse()?)
}

#[test]
fn the_server_stays_under_50_mb_with_every_slot_full() -> Tried<()> {
    let (server, addr) = start()?;
    let (status, opened) = post(&addr, "/plans", None, "")?;
    assert_eq!(status, 201);
    let token = opened["token"].as_str().ok_or("no token")?.to_owned();

    let done = Arc::new(AtomicBool::new(false));
    let pid = server.0.id();
    let sampler = {
        let done = Arc::clone(&done);
        thread::spawn(move || -> Tried<u64> {
            let mut peak = 0;
            while !done.load(Ordering::Relaxed) {
                peak = peak.max(resident_kib(pid)?);
                thread::sleep(SAMPLE_EVERY);
            }
            Ok(peak)
        })
    };
    let devices: Vec<_> = (0..DEVICES)
        .map(|device| {
            let (addr, token) = (addr.clone(), token.clone());
            thread::spawn(move || -> Tried<()> {
                let body = full_body(device);
                for _ in 0..ROUNDS {
                    let (status, got) = post(&addr, "/sync", Some(&token), &body)?;
                    assert_eq!(status, 200, "{got}");
                }
                Ok(())
            })
        })
        .collect();
    for d in devices {
        d.join().map_err(|_| "a device panicked")??;
    }
    done.store(true, Ordering::Relaxed);
    let peak = sampler.join().map_err(|_| "the sampler panicked")??;
    println!("peak resident memory: {peak} KiB");
    assert!(peak < CEILING_KIB, "{peak} KiB is over {CEILING_KIB} KiB");
    Ok(())
}
