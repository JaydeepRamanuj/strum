import { useId, useState, type FormEvent } from 'react';
import { Button } from '@/components/Button';
import { inputClass, labelClass } from '@/components/fieldStyles';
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

const EMPTY: RoomDetails = { name: '', genre: '', description: null, activeTimes: '' };

/** Name, genre, usual times and description. Lengths match `firestore.rules`. */
export function RoomDetailsDialog({
  title,
  submitLabel,
  initial = EMPTY,
  onSubmit,
  onClose,
}: RoomDetailsDialogProps) {
  const formId = useId();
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
      <span className={labelClass}>{label}</span>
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
    <Modal
      open
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId} disabled={busy || !name.trim()}>
            {submitLabel}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} className="space-y-3">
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
          <span className={labelClass}>Description (optional)</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={300}
            rows={3}
            className={`${inputClass} h-auto! resize-none py-2`}
          />
        </label>
        {error && (
          <p role="alert" className="text-danger">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}
