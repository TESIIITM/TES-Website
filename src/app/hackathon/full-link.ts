import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

/**
 * A private path as a full link, for showing and copying. Not only drawn in the browser:
 * when a form is sent as a plain post (the page's script not in charge yet), the server
 * runs the action and draws its result, where there is no window. There it stays the
 * path, and the browser fills in the address once it takes over.
 */
export function useFullLink(path: string): string {
  return useSyncExternalStore(subscribe, () => new URL(path, window.location.href).toString(), () => path);
}
