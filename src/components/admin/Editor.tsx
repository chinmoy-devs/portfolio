'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Bold, Check, Code, ExternalLink, Heading2, ImagePlus, Images, Link2, List, Trash2, X } from 'lucide-react';
import { PostInput, deletePost, savePost, uploadImage } from '@/app/admin/actions';
import '@/app/blog/[slug]/article.css';
import { TOPICS, Topic } from '@/data/posts';
import { toHtml, toSlug } from '@/lib/markdown';
import type { AdminPost } from '@/lib/posts';
import { SITE_URL } from '@/lib/site';
import { MediaPicker } from './MediaPicker';
import { DESCRIPTION_LIMIT, TITLE_LIMIT, checkSeo } from './checks';
import { shrinkImage } from './image';

const cut = (text: string, limit: number) => (text.length > limit ? `${text.slice(0, limit).trimEnd()} …` : text);

/** Icon, name, then what goes before and after the chosen words, and a sample where nothing is chosen. */
const TOOLS = [
  [Heading2, 'Heading', '\n## ', '\n', 'Heading'],
  [Bold, 'Bold', '**', '**', 'bold words'],
  [Link2, 'Link', '[', '](https://)', 'words of the link'],
  [List, 'List', '\n- ', '\n', 'First point'],
  [Code, 'Code', '\n```php\n', '\n```\n', '// code'],
] as const;

export function Editor({ post }: { post?: AdminPost }) {
  const router = useRouter();
  const [form, setForm] = useState({
    slug: post?.slug ?? '',
    title: post?.title ?? '',
    topic: post?.topic ?? ('ai' as Topic),
    excerpt: post?.excerpt ?? '',
    body: post?.body ?? '',
    cover: post?.cover ?? '',
    coverAlt: post?.coverAlt ?? '',
    metaTitle: post?.metaTitle ?? '',
    metaDescription: post?.metaDescription ?? '',
    keywords: post?.keywords.join(', ') ?? '',
  });
  // The address follows the title until somebody writes one, and never changes by itself once the article is online
  const [ownSlug, setOwnSlug] = useState(!!post);
  const [changed, setChanged] = useState(false);
  const [preview, setPreview] = useState(false);
  const [message, setMessage] = useState<{ bad: boolean; text: string }>();
  const [saving, startSaving] = useTransition();
  const [uploading, setUploading] = useState(false);
  const text = useRef<HTMLTextAreaElement>(null);
  const remove = useRef<HTMLDialogElement>(null);
  // What the picture chosen from the media is for
  const [picking, setPicking] = useState<'cover' | 'text'>();
  const online = post?.status === 'published';

  useEffect(() => {
    if (!changed) return;
    const ask = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', ask);
    return () => window.removeEventListener('beforeunload', ask);
  }, [changed]);

  const set = (values: Partial<typeof form>) => {
    setForm((was) => ({ ...was, ...values }));
    setChanged(true);
    setMessage(undefined);
  };
  const setTitle = (title: string) => set(ownSlug ? { title } : { title, slug: toSlug(title).slice(0, 80).replace(/-$/, '') });

  const values = {
    ...form,
    title: form.title.trim(),
    slug: form.slug.trim(),
    excerpt: form.excerpt.trim(),
    coverAlt: form.coverAlt.trim(),
    metaTitle: form.metaTitle.trim(),
    metaDescription: form.metaDescription.trim(),
    keywords: form.keywords.split(',').map((word) => word.trim()).filter(Boolean),
  };

  const save = (status: PostInput['status']) =>
    startSaving(async () => {
      const result = await savePost({ ...values, id: post?.id ?? null, status }).catch(() => ({ problem: 'No connection. Your text is still here, try again.', id: undefined }));
      if (result.problem) return setMessage({ bad: true, text: result.problem });
      setChanged(false);
      setMessage({ bad: false, text: status === 'published' ? 'Saved. It is online now.' : 'Saved as a draft. Visitors do not see it.' });
      if (!post) router.replace(`/admin/posts/${result.id}`);
    });

  /** Puts Markdown around the chosen words, or a sample where nothing is chosen. */
  const wrap = (before: string, after: string, sample: string) => {
    const field = text.current!;
    const [from, to] = [field.selectionStart, field.selectionEnd];
    const chosen = form.body.slice(from, to) || sample;
    set({ body: form.body.slice(0, from) + before + chosen + after + form.body.slice(to) });
    requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(from + before.length, from + before.length + chosen.length);
    });
  };

  const upload = async (file: File | undefined, onUrl: (url: string) => void) => {
    if (!file) return;
    setUploading(true);
    setMessage(undefined);
    try {
      const result = await uploadImage(await shrinkImage(file));
      if (result.url) onUrl(result.url);
      else setMessage({ bad: true, text: result.problem! });
    } catch {
      setMessage({ bad: true, text: 'The picture could not be uploaded. Use a JPG, PNG or WebP file.' });
    }
    setUploading(false);
  };

  const addPicture = (url: string) => wrap('\n![', `](${url} "Caption")\n`, 'What is on the picture');

  const checks = checkSeo(values);

  return (
    <main className="admin-main">
      <div className="admin-head editor-head">
        <div>
          <h1 className="display">{post ? 'Edit article' : 'New article'}</h1>
          <p>
            {online ? 'Online' : 'Draft'}
            {changed && ', not saved yet'}
          </p>
        </div>
        <div className="editor-buttons">
          {online && (
            <a href={`/blog/${post.slug}`} target="_blank" className="button button-line">
              <ExternalLink size={18} aria-hidden="true" />
              See it
            </a>
          )}
          <button type="button" className="button button-line" disabled={saving || uploading} onClick={() => save('draft')}>
            {online ? 'Take offline' : 'Save draft'}
          </button>
          <button type="button" className="button" disabled={saving || uploading} onClick={() => save('published')}>
            {saving ? 'Saving' : online ? 'Save changes' : 'Publish'}
          </button>
        </div>
      </div>
      <p role="status" className={`editor-message${message?.bad ? ' admin-problem' : ''}`}>
        {uploading ? 'Uploading the picture' : message?.text}
      </p>

      <div className="editor">
        <div className="editor-main">
          <label className="field">
            <span>Title</span>
            <input value={form.title} onChange={(e) => setTitle(e.target.value)} className="editor-title" />
          </label>
          <label className="field">
            <span>Short summary</span>
            <textarea rows={3} value={form.excerpt} onChange={(e) => set({ excerpt: e.target.value })} />
            <small>Shown on the blog card and under the title.</small>
          </label>

          <div className="field">
            <div className="editor-tabs">
              <label htmlFor="editor-body">Text</label>
              <div role="group" aria-label="View">
                <button type="button" aria-pressed={!preview} onClick={() => setPreview(false)}>
                  Write
                </button>
                <button type="button" aria-pressed={preview} onClick={() => setPreview(true)}>
                  Preview
                </button>
              </div>
            </div>
            {preview ? (
              <div className="editor-preview article-text" dangerouslySetInnerHTML={{ __html: toHtml(form.body || 'Nothing written yet.') }} />
            ) : (
              <>
                <div className="editor-tools">
                  {TOOLS.map(([Icon, label, before, after, sample]) => (
                    <button key={label} type="button" onClick={() => wrap(before, after, sample)} title={label} aria-label={label}>
                      <Icon size={20} aria-hidden="true" />
                    </button>
                  ))}
                  <button type="button" onClick={() => setPicking('text')} title="Picture from the media" aria-label="Picture from the media">
                    <Images size={20} aria-hidden="true" />
                  </button>
                  <label title="Upload a picture">
                    <ImagePlus size={20} aria-hidden="true" />
                    <span className="sr-only">Add a picture to the text</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      disabled={uploading}
                      onChange={(e) => {
                        upload(e.target.files?.[0], addPicture);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
                <textarea
                  id="editor-body"
                  ref={text}
                  rows={26}
                  value={form.body}
                  onChange={(e) => set({ body: e.target.value })}
                  className="editor-body"
                  data-lenis-prevent
                />
              </>
            )}
          </div>
        </div>

        <aside className="editor-side">
          <section>
            <h2>Article</h2>
            <label className="field">
              <span>Topic</span>
              <select value={form.topic} onChange={(e) => set({ topic: e.target.value as Topic })}>
                {Object.entries(TOPICS).map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Address</span>
              <input
                value={form.slug}
                spellCheck={false}
                onChange={(e) => {
                  setOwnSlug(true);
                  set({ slug: e.target.value.toLowerCase().replace(/\s+/g, '-') });
                }}
              />
              <small>/blog/{form.slug || '…'}. The old address keeps working if you change it.</small>
            </label>
            <div className="field">
              <span>Cover picture</span>
              <label className="editor-cover">
                {form.cover ? <Image src={form.cover} alt="" fill sizes="340px" className="object-cover" /> : <ImagePlus size={30} aria-hidden="true" />}
                <span className="editor-cover-label">{form.cover ? 'Change picture' : 'Choose a picture'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  disabled={uploading}
                  onChange={(e) => {
                    upload(e.target.files?.[0], (cover) => set({ cover }));
                    e.target.value = '';
                  }}
                />
              </label>
              <button type="button" className="editor-pick" onClick={() => setPicking('cover')}>
                <Images size={18} aria-hidden="true" />
                Choose from the media
              </button>
              <small>Wide pictures fit best (16 to 10).</small>
            </div>
            <label className="field">
              <span>What is on the cover</span>
              <input value={form.coverAlt} onChange={(e) => set({ coverAlt: e.target.value })} />
              <small>For Google Images and people who cannot see it.</small>
            </label>
          </section>

          <section>
            <h2>Google and sharing</h2>
            <div className="editor-google">
              <span>{SITE_URL.replace('https://', '')} › blog › {values.slug || '…'}</span>
              <b>{cut(values.metaTitle || values.title || 'Title of the article', TITLE_LIMIT)}</b>
              <p>{cut(values.metaDescription || values.excerpt || 'The description of the article.', DESCRIPTION_LIMIT)}</p>
            </div>
            <label className="field">
              <span>Meta title</span>
              <input value={form.metaTitle} placeholder={form.title} onChange={(e) => set({ metaTitle: e.target.value })} />
              <small>Empty: the title is used.</small>
            </label>
            <label className="field">
              <span>Meta description</span>
              <textarea rows={4} value={form.metaDescription} placeholder={form.excerpt} onChange={(e) => set({ metaDescription: e.target.value })} />
            </label>
            <label className="field">
              <span>Keywords</span>
              <input value={form.keywords} onChange={(e) => set({ keywords: e.target.value })} />
              <small>With commas between them, the most important first.</small>
            </label>
            <h3>
              {checks.filter(({ good }) => good).length} of {checks.length} checks are good
            </h3>
            <ul className="editor-checks">
              {checks.map(({ good, text }) => (
                <li key={text} data-good={good}>
                  {good ? <Check size={18} aria-label="Good" /> : <X size={18} aria-label="Missing" />}
                  {text}
                </li>
              ))}
            </ul>
          </section>

          {post && (
            <button type="button" className="editor-delete" onClick={() => remove.current?.showModal()}>
              <Trash2 size={18} aria-hidden="true" />
              Delete this article
            </button>
          )}
        </aside>
      </div>

      {picking && (
        <MediaPicker
          onClose={() => setPicking(undefined)}
          onPick={(url) => {
            if (picking === 'cover') set({ cover: url });
            else addPicture(url);
            setPicking(undefined);
          }}
        />
      )}

      {post && (
        <dialog ref={remove} className="admin-dialog" aria-labelledby="delete-title">
          <h2 id="delete-title">Delete “{post.title}”?</h2>
          <p>It cannot be brought back. To hide it, take it offline instead.</p>
          <div className="editor-buttons">
            <button type="button" className="button button-line" onClick={() => remove.current?.close()}>
              Keep it
            </button>
            <button type="button" className="button" disabled={saving} onClick={() => startSaving(() => deletePost(post.id))}>
              Delete
            </button>
          </div>
        </dialog>
      )}
    </main>
  );
}
