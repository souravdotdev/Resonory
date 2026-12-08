/*
 * Whether this User's Library has ever shown an Item in this browser. The API has no such signal, so the
 * empty Library uses it to tell a User who deleted everything (the quieter version) from a new one (the
 * first run). It is per browser and per User id, so another browser or device, cleared storage, or a
 * blocked storage all read as "never had Items" and show the first run again. Every read and write is
 * guarded: storage can be missing or throw (private windows, blocked site data), and the Library must
 * render correctly without it.
 */
const key = (userId: string) => `resonory:library-had-items:${userId}`;

export function hadItems(userId: string): boolean {
  try {
    return window.localStorage.getItem(key(userId)) === "1";
  } catch {
    return false;
  }
}

export function rememberHadItems(userId: string): void {
  try {
    window.localStorage.setItem(key(userId), "1");
  } catch {
    // Without storage the User simply sees the first run again after deleting everything.
  }
}
