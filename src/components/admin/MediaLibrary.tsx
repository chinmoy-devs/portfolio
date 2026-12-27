'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { Check, Link2, Trash2, Upload } from 'lucide-react';
import { deleteImage, refreshMedia, uploadImage } from '@/app/admin/actions';
import type { Media } from '@/lib/media';
import { shrinkImage } from './image';

const size = (bytes: number) => (bytes > 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1000))} KB`);

export function MediaLibrary({ media }: { media: Media[] }) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState('');
  const [over, setOver] = useState(false);
  const [doomed, setDoomed] = useState<Media>();
  const dialog = useRef<HTMLDialogElement>(null);

  const upload = async (files: File[]) => {
    if (!files.length || busy) return;
    setBusy(true);
    const failed: string[] = [];
    for (const [i, file] of files.entries()) {
      setMessage(`Uploading ${i + 1} of ${files.length}`);
      const result = await shrinkImage(file).then(uploadImage).catch(() => ({ url: undefined }));
      if (!result.url) failed.push(file.name);
    }
    await refreshMedia().catch(() => {});
    setBusy(false);
    const done = files.length - failed.length;
    setMessage(
      [done && `${done} ${done === 1 ? 'picture' : 'pictures'} uploaded.`, failed.length && `Not uploaded: ${failed.join(', ')}. Use JPG, PNG or WebP.`].filter(Boolean).join(' ')
    );
  };

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(new URL(url, window.location.origin).href);
      setCopied(url);
      setTimeout(() => setCopied((was) => (was === url ? '' : was)), 2000);
    } catch {
      setMessage(`The browser did not allow copying. The link is ${new URL(url, window.location.origin).href}`);
    }
  };

  const remove = async () => {
    if (!doomed?.id) return;
    setBusy(true);
    // Somebody may have put it into an article since this list was made: then the dialog stays and says so
    const result = await deleteImage(doomed.id, doomed.usedIn.length > 0).catch(() => null);
    setBusy(false);
    if (result?.usedIn) return setDoomed({ ...doomed, usedIn: result.usedIn });
    dialog.current?.close();
    setMessage(result ? `${doomed.name} is deleted.` : 'It could not be deleted. Try again.');
  };

  return (
    <>
      <label
        className="media-drop"
        data-over={over}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          upload([...e.dataTransfer.files]);
        }}
      >
        <Upload size={26} aria-hidden="true" />
        <b>Upload pictures</b>
        <span>Choose one or more, or drop them here. Big ones are made smaller for the web.</span>
        <input
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          disabled={busy}
          onChange={(e) => {
            upload([...(e.target.files ?? [])]);
            e.target.value = '';
          }}
        />
      </label>
      <p role="status" className="editor-message">
        {message}
      </p>
      <ul className="media-grid">
        {media.map((image) => (
          <li key={image.url}>
            <a href={image.url} target="_blank" className="media-photo" aria-label={`Open ${image.name}`}>
              <Image src={image.url} alt="" fill sizes="(min-width: 700px) 260px, 45vw" className="object-cover" />
            </a>
            <b title={image.name}>{image.name}</b>
            <p>
              {image.width} × {image.height}
              {image.bytes > 0 && `, ${size(image.bytes)}`}
              <br />
              {image.usedIn.length ? `Used in ${image.usedIn.length} ${image.usedIn.length === 1 ? 'article' : 'articles'}` : 'Not used'}
            </p>
            <div>
              <button type="button" onClick={() => copy(image.url)}>
                {copied === image.url ? <Check size={18} aria-hidden="true" /> : <Link2 size={18} aria-hidden="true" />}
                {copied === image.url ? 'Copied' : 'Copy link'}
              </button>
              {image.id && (
                <button
                  type="button"
                  aria-label={`Delete ${image.name}`}
                  title="Delete"
                  onClick={() => {
                    setDoomed(image);
                    dialog.current?.showModal();
                  }}
                >
                  <Trash2 size={18} aria-hidden="true" />
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
      <dialog ref={dialog} className="admin-dialog" aria-labelledby="media-delete">
        <h2 id="media-delete">Delete {doomed?.name}?</h2>
        {doomed?.usedIn.length ? (
          <p>
            <strong>It is shown in: {doomed.usedIn.join(', ')}.</strong> There would be an empty place in {doomed.usedIn.length === 1 ? 'that article' : 'those articles'}.
          </p>
        ) : (
          <p>No article shows it. It cannot be brought back.</p>
        )}
        <div className="editor-buttons">
          <button type="button" className="button button-line" onClick={() => dialog.current?.close()}>
            Keep it
          </button>
          <button type="button" className="button" disabled={busy} onClick={remove}>
            {doomed?.usedIn.length ? 'Delete anyway' : 'Delete'}
          </button>
        </div>
      </dialog>
    </>
  );
}
