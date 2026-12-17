// A new device's short id, which every id it gives carries (A45).

/** How many base-36 characters the id has: 36^6 makes two devices of one plan sharing it unlikely. */
const LENGTH = 6
const BASE = 36

/**
 * @effects draws randomness
 */
export function newDeviceId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(LENGTH))
  return Array.from(bytes, (b) => (b % BASE).toString(BASE)).join("")
}
