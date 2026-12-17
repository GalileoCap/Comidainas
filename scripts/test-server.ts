// Vitest's global setup: starts the sync server that `cargo test` built, on a free port and an
// empty database, and gives the tests its address as `api`.
import { spawn } from "node:child_process"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { createInterface } from "node:readline"
import type { GlobalSetup } from "./test-context"

const BINARY = "server/target/debug/comidainas-server"

const setup: GlobalSetup = async (project) => {
  const dir = mkdtempSync(join(tmpdir(), "comidainas-"))
  const server = spawn(BINARY, [], {
    env: { ...process.env, COMIDAINAS_PORT: "0", COMIDAINAS_DB: join(dir, "test.db") },
    stdio: ["ignore", "pipe", "inherit"],
  })
  const stop = (): void => {
    server.kill()
    rmSync(dir, { recursive: true, force: true })
  }
  const line = await new Promise<string>((resolve, reject) => {
    server.once("error", (e) =>
      reject(new Error(`${BINARY} did not start (cd server && cargo build): ${e.message}`)),
    )
    createInterface({ input: server.stdout }).once("line", resolve)
  })
  const addr = /listening on ([^,]+),/.exec(line)?.[1]
  if (addr === undefined) {
    stop()
    throw new Error(`the server said no address: ${line}`)
  }
  project.provide("api", `http://${addr}`)
  return stop
}

export default setup
