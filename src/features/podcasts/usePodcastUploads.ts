import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from '@/components/toastStore';
import { isBusy, usePodcastUpload } from './podcastUpload';

const READY_TOAST_MS = 8000;

/**
 * Mount once inside the signed-in layout. When a podcast has been uploaded, opens it if the upload
 * page is still on screen, else says it is ready. Asks before the app is closed during an upload.
 */
export function usePodcastUploads(): void {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const finished = usePodcastUpload((s) => s.finished);
  const busy = usePodcastUpload(isBusy);
  const failed = usePodcastUpload((s) => s.phase === 'failed');
  const onUploadPage = useRef(false);
  useEffect(() => {
    onUploadPage.current = pathname === '/podcasts/upload';
  }, [pathname]);

  useEffect(() => {
    if (!finished) return;
    usePodcastUpload.getState().dismissFinished();
    const { id, title, added } = finished;
    const message =
      added === null
        ? `“${title}” is ready`
        : `Added ${added} ${added === 1 ? 'part' : 'parts'} to “${title}”`;
    const open = () => void navigate(`/podcast/${id}`);
    if (onUploadPage.current) {
      open();
      toast.success(message);
    } else {
      toast.withAction(message, { label: 'Open', onClick: open }, READY_TOAST_MS);
    }
  }, [finished, navigate]);

  useEffect(() => {
    if (!failed || onUploadPage.current) return;
    const { target } = usePodcastUpload.getState();
    toast.withAction(
      "Your podcast didn't finish uploading",
      {
        label: 'View',
        onClick: () => void navigate(`/podcasts/upload${target ? `?to=${target}` : ''}`),
      },
      READY_TOAST_MS,
    );
  }, [failed, navigate]);

  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [busy]);
}
