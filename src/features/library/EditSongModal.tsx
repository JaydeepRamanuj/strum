import { useRef, useState, type FormEvent } from 'react';
import { Button } from '@/components/Button';
import { Cover } from '@/components/Cover';
import { inputClass, labelClass, textLinkClass } from '@/components/fieldStyles';
import { Modal } from '@/components/Modal';
import { toast } from '@/components/toastStore';
import { uploadToCloudinary } from '@/features/upload/cloudinaryUpload';
import { useAuth } from '@/features/auth/useAuth';
import { ownerNameFor } from '@/features/discover/publicSongs';
import { friendlyError } from '@/lib/errors';
import type { Song } from '@/types/song';
import { adminUpdateSongInfo, updateSongInfo } from './songApi';

interface EditSongModalProps {
  song: Song;
  onClose: () => void;
}

/**
 * Edit title/artist/album, optionally replace the cover, and share or unshare in Discover.
 * An admin opening someone else's public song gets the same form without the Public switch.
 * Parent should pass `key={song.id}` so the form resets for each song.
 */
export function EditSongModal({ song, onClose }: EditSongModalProps) {
  const { user } = useAuth();
  // Someone else's public song, opened by an admin from Discover.
  const adminEdit = !!song.owner && song.owner.uid !== user?.uid;
  const [title, setTitle] = useState(song.title);
  const [artist, setArtist] = useState(song.artist);
  const [album, setAlbum] = useState(song.album ?? '');
  const [isPublic, setIsPublic] = useState(song.isPublic);
  const [newCover, setNewCover] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const onPickCover = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Choose an image file for the cover.');
      return;
    }
    setError(null);
    setNewCover(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const cleanTitle = title.trim();
    if (!cleanTitle || cleanTitle.length > 200) {
      setError('Title is required (up to 200 characters).');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      let coverPublicId = song.coverPublicId;
      let coverUrl = song.coverUrl;
      if (newCover) {
        const uploaded = await uploadToCloudinary(newCover, {
          resourceType: 'image',
          folder: `strum/covers/${user.uid}`,
          filename: 'cover',
          tags: ['strum', user.uid],
          context: { title: cleanTitle, artist: artist.trim() },
        });
        coverPublicId = uploaded.public_id;
        coverUrl = uploaded.secure_url;
      }
      const patch = {
        title: cleanTitle,
        artist: artist.trim() || 'Unknown Artist',
        album: album.trim() || null,
        coverPublicId,
        coverUrl,
      };
      if (adminEdit && song.owner) {
        await adminUpdateSongInfo({ ...song, owner: song.owner }, patch);
      } else {
        await updateSongInfo({ uid: user.uid, name: ownerNameFor(user) }, song, {
          ...patch,
          isPublic,
        });
      }
      toast.success('Song updated');
      onClose();
    } catch (err) {
      setError(friendlyError(err, "Couldn't save changes. Try again."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={saving ? () => undefined : onClose}
      title={adminEdit ? `Edit song (shared by ${song.owner?.name})` : 'Edit song'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="edit-song-form" disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </>
      }
    >
      <form id="edit-song-form" onSubmit={save} className="space-y-3">
        <div className="flex items-center gap-3.5">
          <Cover src={previewUrl ?? song.coverUrl} seed={song.id} className="size-18" />
          <div>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className={textLinkClass}
            >
              Replace cover
            </button>
            <p className="text-xs text-muted">JPG, PNG or WebP</p>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => onPickCover(e.target.files?.[0])}
            />
          </div>
        </div>

        <label className="block">
          <span className={labelClass}>Title</span>
          <input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="block">
          <span className={labelClass}>Artist</span>
          <input
            className={inputClass}
            value={artist}
            onChange={(e) => setArtist(e.target.value)}
          />
        </label>
        <label className="block">
          <span className={labelClass}>Album</span>
          <input className={inputClass} value={album} onChange={(e) => setAlbum(e.target.value)} />
        </label>

        {adminEdit ? (
          <p className="text-xs text-muted">
            You're editing this as an admin. The change also shows in {song.owner?.name}'s library.
          </p>
        ) : (
          <label className="flex cursor-pointer items-center gap-3 rounded-[9px] border border-border px-3 py-2.5">
            <input
              type="checkbox"
              role="switch"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="peer sr-only"
            />
            <span className="min-w-0 flex-1">
              <span className="block font-medium">Public</span>
              <span className="block text-xs text-muted">
                Friends on Strum can find and play it in Discover, and add it to their playlists.
                They see your name, not your email.
              </span>
            </span>
            <span
              aria-hidden
              className="relative h-[25px] w-10.5 shrink-0 rounded-lg bg-border outline-2 outline-offset-2 outline-transparent transition-colors peer-checked:bg-accent peer-focus-visible:outline-accent after:absolute after:top-[3px] after:left-[3px] after:size-[19px] after:rounded-[5px] after:bg-fg after:transition-transform peer-checked:after:translate-x-[17px] peer-checked:after:bg-accent-fg"
            />
          </label>
        )}

        {error && (
          <p role="alert" className="text-danger">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}
