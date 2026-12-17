// What vitest's global setup (scripts/test-server.ts) is, and what it gives the tests.
import type { TestProject } from "vitest/node"

/** A global setup: it starts what the tests need, and returns how to stop it. */
export type GlobalSetup = (project: TestProject) => Promise<() => void>

declare module "vitest" {
  export interface ProvidedContext {
    /** The address of the sync server the setup started. */
    api: string
  }
}
