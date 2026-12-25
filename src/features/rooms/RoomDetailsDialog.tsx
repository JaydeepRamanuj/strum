import { useState, type FormEvent } from 'react';
import { Button } from '@/components/Button';
import { Modal } from '@/components/Modal';
import { friendlyError, ValidationError } from '@/lib/errors';
import type { RoomDetails } from '@/types/room';

interface RoomDetailsDialogProps {
  title: string;
  submitLabel: string;
  initial?: RoomDetails;
  onSubmit: (details: RoomDetails) => Promise<void>;
  onClose: () => void;
}

const inputClass =
  'h-10 w-full rounded-lg border border-border bg-surface-2 px-3 text-sm outline-none focus:border-accent';

const EMPTY: RoomDetails = { name: '', genre: '', description: null, activeTimes: '' };

/** Name, genre, usual times and description. Lengths match `firestore.rules`. */
export function RoomDetailsDialog({
  title,
  submitLabel,
  initial = EMPTY,
  onSubmit,
  onClose,
}: RoomDetailsDialogProps) {
  const [name, setName] = useState(initial.name);
  const [genre, setGenre] = useState(initial.genre);
  const [activeTimes, setActiveTimes] = useState(initial.activeTimes);
  const [description, setDescription] = useState(initial.description ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (!name.trim()) throw new ValidationError('Give your room a name first.');
      await onSubmit({
        name: name.trim(),
        genre: genre.trim(),
        activeTimes: activeTimes.trim(),
        description: description.trim() || null,
      });
      onClose();
    } catch (err) {
      setError(friendlyError(err, "Couldn't save. Check your connection and try again."));
      setBusy(false);
    }
  };

  const field = (
    label: string,
    value: string,
    onChange: (value: string) => void,
    maxLength: number,
    placeholder: string,
    hint?: string,
  ) => (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-muted">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={maxLength}
        placeholder={placeholder}
        className={inputClass}
      />
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );

  return (
    <Modal open onClose={onClose} title={title}>
      <form onSubmit={submit} className="space-y-3">
        {field('Room name', name, setName, 60, 'Late Night Lo-fi')}
        {field('Genre (optional)', genre, setGenre, 40, 'Lo-fi')}
        {field(
          'Usually active (optional)',
          activeTimes,
          setActiveTimes,
          100,
          'Fri–Sun, 10 pm–1 am',
          'Just so friends know when to drop in. You can start the room any time.',
        )}
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted">Description (optional)</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={300}
            rows={3}
            className="w-full resize-none rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm outline-none focus:border-accent"
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy || !name.trim()}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
