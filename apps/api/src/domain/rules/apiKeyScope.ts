/** One thing an API key may do: an action on a resource, as the auth library stores it. */
export interface ApiKeyScope {
  resource: string;
  action: string;
}

/** The one scope a key made through the API holds, and the one the save route asks for. */
export const CREATE_ITEMS: ApiKeyScope = { resource: "items", action: "create" };

/** Whether the held scopes include the needed one. */
export function hasScope(held: readonly ApiKeyScope[], needed: ApiKeyScope): boolean {
  return held.some((s) => s.resource === needed.resource && s.action === needed.action);
}
