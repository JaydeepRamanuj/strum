import { useNavigate } from 'react-router-dom';
import { Segmented } from '@/components/Segmented';

/** Switches between uploading songs and uploading a podcast. */
export function UploadKind({ value }: { value: 'songs' | 'podcast' }) {
  const navigate = useNavigate();
  return (
    <div className="px-4 pb-3.5 md:px-6">
      <Segmented
        label="What to upload"
        value={value}
        onChange={(kind) =>
          navigate(kind === 'songs' ? '/upload' : '/podcasts/upload', { replace: true })
        }
        options={[
          { id: 'songs', label: 'Songs' },
          { id: 'podcast', label: 'Podcast' },
        ]}
      />
    </div>
  );
}
