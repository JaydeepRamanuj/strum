import {
  useRef,
  useState,
  type ChangeEvent,
  type InputHTMLAttributes,
  type PointerEvent,
} from 'react';
import { usePlayerStore } from './playerStore';

interface Seek {
  /** Position to show: where the user is dragging to, or where the song is. */
  positionSec: number;
  durationSec: number;
  inputProps: InputHTMLAttributes<HTMLInputElement>;
}

/** Seeking with a range input: dragging moves the playhead, letting go seeks. */
export function useSeek(): Seek {
  const positionSec = usePlayerStore((s) => s.positionSec);
  const durationSec = usePlayerStore((s) => s.durationSec);
  const seek = usePlayerStore((s) => s.seek);
  const hasSong = usePlayerStore((s) => s.queue.length > 0);
  const inRoom = usePlayerStore((s) => s.roomId !== null);
  const [dragValue, setDragValue] = useState<number | null>(null);
  const dragging = useRef(false);

  const max = durationSec > 0 ? durationSec : 0;
  const shown = Math.min(dragValue ?? positionSec, max || positionSec);

  return {
    positionSec: shown,
    durationSec: max,
    inputProps: {
      min: 0,
      max,
      step: 0.1,
      value: shown,
      disabled: !hasSong || max === 0 || inRoom,
      onPointerDown: () => {
        dragging.current = true;
      },
      onChange: (e: ChangeEvent<HTMLInputElement>) => {
        const value = Number(e.target.value);
        if (dragging.current) setDragValue(value);
        else seek(value); // keyboard or assistive tech: commit straight away
      },
      onPointerUp: (e: PointerEvent<HTMLInputElement>) => {
        dragging.current = false;
        if (dragValue !== null) {
          seek(Number(e.currentTarget.value));
          setDragValue(null);
        }
      },
      onPointerCancel: () => {
        dragging.current = false;
        setDragValue(null);
      },
    },
  };
}
