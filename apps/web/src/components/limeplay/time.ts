// Vendored from Limeplay (MIT, Rohan Gupta): see LICENSE and NOTICE.md, which lists what is changed.
const MAX_SAFE_SECONDS = 8.64e12

export function formatTimestamp(seconds: number, showHours = false): string {
  if (!Number.isFinite(seconds) || seconds <= 0 || seconds > MAX_SAFE_SECONDS) {
    return showHours ? "00:00:00" : "00:00"
  }

  const totalSeconds = Math.floor(seconds)
  const HH = Math.floor(totalSeconds / 3600)
    .toString()
    .padStart(2, "0")
  const MM = Math.floor((totalSeconds % 3600) / 60)
    .toString()
    .padStart(2, "0")
  const SS = Math.floor(totalSeconds % 60)
    .toString()
    .padStart(2, "0")

  return showHours ? `${HH}:${MM}:${SS}` : `${MM}:${SS}`
}
