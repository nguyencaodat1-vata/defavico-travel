import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** `false` trong HTML từ server, `true` khi phần tương tác đã sẵn sàng. */
export function useHydrated(): boolean {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
