'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { getMedia } from '@/app/admin/actions';
import type { Media } from '@/lib/media';

/** Lets the writer choose a picture that is already on the site. */
export function MediaPicker({ onPick, onClose }: { onPick: (url: string) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [media, setMedia] = useState<Media[]>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    dialog.current?.showModal();
    getMedia().then(setMedia, () => setFailed(true));
  }, []);

  return (
    <dialog ref={dialog} className="admin-dialog media-dialog" aria-labelledby="picker-title" onClose={onClose} data-lenis-prevent>
      <h2 id="picker-title">Choose a picture</h2>
      <p role="status">{failed ? 'The pictures could not be loaded. Close this and try again.' : !media ? 'Loading the pictures' : media.length ? '' : 'No pictures yet. Upload one first.'}</p>
      <ul className="media-grid">
        {media?.map(({ url, name }) => (
          <li key={url}>
            <button type="button" className="media-photo" onClick={() => onPick(url)} aria-label={`Use ${name}`}>
              <Image src={url} alt="" fill sizes="200px" className="object-cover" />
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="button button-line" onClick={() => dialog.current?.close()}>
        Close
      </button>
    </dialog>
  );
}
