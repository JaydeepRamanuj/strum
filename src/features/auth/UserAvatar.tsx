import { useState } from 'react';

interface UserAvatarProps {
  name: string;
  photoURL: string | null;
}

/** Google profile photo, falling back to the first letter of the name. */
export function UserAvatar({ name, photoURL }: UserAvatarProps) {
  const [failed, setFailed] = useState(false);

  if (photoURL && !failed) {
    return (
      <img
        src={photoURL}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="size-8.5 shrink-0 rounded-[9px] object-cover"
      />
    );
  }

  return (
    <span
      aria-hidden
      className="grid size-8.5 shrink-0 place-items-center rounded-[9px] bg-fg text-xs font-semibold text-bg"
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}
