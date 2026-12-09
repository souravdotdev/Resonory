import { ApiError } from "@/lib/api";

/**
 * What a signed-in page does with a failed API call: an `unauthorized` answer means the Session has ended,
 * so it goes to the gate (`endSession`, from `useSession`) with no message; any other failure runs `fail`
 * (the page's own error toast or state).
 */
export function endSessionOrFail(error: unknown, endSession: () => void, fail: () => void): void {
  if (error instanceof ApiError && error.code === "unauthorized") endSession();
  else fail();
}
