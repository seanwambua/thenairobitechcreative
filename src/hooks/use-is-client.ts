'use client';

import * as React from 'react';

const subscribe = () => () => {};
const getSnapshot = () => true;
const getServerSnapshot = () => false;

/**
 * Returns true on the client after hydration and false during SSR / the first
 * hydration render. Use it to render client-only UI without a mounted-state
 * effect (useSyncExternalStore keeps the server and client snapshots in sync).
 */
export function useIsClient() {
  return React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
