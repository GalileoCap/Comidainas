//! Starts the server on the port and database the environment names, until SIGTERM or Ctrl-C,
//! with the loop that keeps the chains' prices fresh.
//! `comidainas-server backup <file>` copies the database to `<file>` instead, for the daily backup timer.

use std::process::ExitCode;

use axum::http::HeaderValue;
use comidainas_server::chain_calls::refresh_forever;
use comidainas_server::fetch::from_the_web;
use comidainas_server::http::{Server, app};
use comidainas_server::store::Store;
use tokio::net::TcpListener;

/// The port when `COMIDAINAS_PORT` is unset. The panel of `OpalStack` names the port of each app, and 0 asks the
/// system for a free one.
const DEFAULT_PORT: &str = "8787";
/// The database file when `COMIDAINAS_DB` is unset.
const DEFAULT_DB: &str = "comidainas.db";
/// The site, and the development server of `.claude/launch.json`.
const ORIGINS: [&str; 2] = ["https://comidainas.smplworks.net", "http://localhost:5174"];

fn setting(name: &str, default: &str) -> String {
    std::env::var(name).unwrap_or_else(|_| default.to_owned())
}

#[tokio::main(flavor = "current_thread")]
async fn main() -> ExitCode {
    let port = setting("COMIDAINAS_PORT", DEFAULT_PORT);
    let db = setting("COMIDAINAS_DB", DEFAULT_DB);
    let store = match Store::open(&db) {
        Ok(s) => s,
        Err(e) => {
            eprintln!("comidainas-server: cannot open {db}: {e}");
            return ExitCode::FAILURE;
        }
    };
    let args: Vec<String> = std::env::args().skip(1).collect();
    match args.as_slice() {
        [] => {}
        [command, dest] if command == "backup" => {
            return match store.backup(dest) {
                Ok(()) => ExitCode::SUCCESS,
                Err(e) => {
                    eprintln!("comidainas-server: backup to {dest} failed: {e}");
                    ExitCode::FAILURE
                }
            };
        }
        _ => {
            eprintln!("usage: comidainas-server [backup <file>]");
            return ExitCode::FAILURE;
        }
    }
    let listener = match TcpListener::bind(format!("127.0.0.1:{port}")).await {
        Ok(l) => l,
        Err(e) => {
            eprintln!("comidainas-server: cannot listen on port {port}: {e}");
            return ExitCode::FAILURE;
        }
    };
    let origins = ORIGINS.map(HeaderValue::from_static).to_vec();
    // The load test reads the port from this line.
    match listener.local_addr() {
        Ok(addr) => println!("comidainas-server: listening on {addr}, database {db}"),
        Err(e) => eprintln!("comidainas-server: listening, address unknown: {e}"),
    }
    let shared = Server::new(store, from_the_web());
    tokio::spawn(refresh_forever(std::sync::Arc::clone(&shared)));
    let served = axum::serve(listener, app(shared, origins))
        .with_graceful_shutdown(stopped())
        .await;
    if let Err(e) = served {
        eprintln!("comidainas-server: {e}");
        return ExitCode::FAILURE;
    }
    ExitCode::SUCCESS
}

/// Resolves on SIGTERM or Ctrl-C. A signal that cannot be watched resolves at once, so the server
/// stops instead of running unstoppable.
///
/// Effects: watches process signals.
async fn stopped() {
    let Ok(mut term) = tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate())
    else {
        eprintln!("comidainas-server: cannot watch SIGTERM");
        return;
    };
    tokio::select! {
        _ = term.recv() => {}
        _ = tokio::signal::ctrl_c() => {}
    }
}
