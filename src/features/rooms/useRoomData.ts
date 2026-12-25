import { useEffect, useState } from 'react';
import type { Room, RoomListener, RoomRequest } from '@/types/room';
import { subscribeListeners, subscribeRequests, subscribeRoom, subscribeRooms } from './roomApi';
import { serverNow } from './serverClock';

export interface Live<T> {
  data: T | null;
  loading: boolean;
  error: Error | null;
}

type Subscribe<T> = (
  key: string,
  onNext: (value: T) => void,
  onError: (error: Error) => void,
) => () => void;

/** Follows live data for `key`; nothing while it is null. `subscribe` must be a stable function. */
function useLive<T>(subscribe: Subscribe<T>, key: string | null): Live<T> {
  const [state, setState] = useState<{ key: string; data: T | null; error: Error | null } | null>(
    null,
  );

  useEffect(() => {
    if (key === null) return;
    return subscribe(
      key,
      (data) => setState({ key, data, error: null }),
      (error) => setState((prev) => ({ key, data: prev?.key === key ? prev.data : null, error })),
    );
  }, [subscribe, key]);

  const current = state?.key === key ? state : null;
  return {
    data: current?.data ?? null,
    error: current?.error ?? null,
    loading: key !== null && current === null,
  };
}

const allRooms: Subscribe<Room[]> = (_key, onNext, onError) => subscribeRooms(onNext, onError);

export const useRooms = (uid: string | null): Live<Room[]> => useLive(allRooms, uid);
export const useRoom = (id: string | null): Live<Room | null> => useLive(subscribeRoom, id);
export const useRoomRequests = (id: string | null): Live<RoomRequest[]> =>
  useLive(subscribeRequests, id);
export const useRoomListeners = (id: string | null): Live<RoomListener[]> =>
  useLive(subscribeListeners, id);

/** Server time that moves on every second, for progress and "live" labels. */
export function useServerNow(): number {
  const [now, setNow] = useState(serverNow);
  useEffect(() => {
    const timer = setInterval(() => setNow(serverNow()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
