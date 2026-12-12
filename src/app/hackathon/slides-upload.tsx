'use client';

import { useEffect, useRef, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { FileText, X } from 'lucide-react';
import { SLIDES_BUCKET } from '@/lib/hackathon/options';
import { startSlidesUpload } from './actions';

type Props = {
  /** What a returned form or a draft already holds. */
  defaultPath: string;
  defaultName: string;
  /** Slides saved with the team earlier, kept unless replaced (edits only). */
  saved: string | null;
  describedBy?: string;
  /** Lets the form refresh its pass, progress and draft once a file is in. */
  onChange: () => void;
};

type Upload = { state: 'idle' | 'uploading' | 'done' | 'error'; path: string; name: string; error?: string };

const size = (bytes: number) => (bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

/**
 * The idea's slides, uploaded the moment a file is chosen: the server checks the
 * file and hands out a one-time link, and the browser sends the file straight to
 * private storage. The form then carries only the file's path.
 */
export function SlidesUpload({ defaultPath, defaultName, saved, describedBy, onChange }: Props) {
  const [upload, setUpload] = useState<Upload>({ state: defaultPath ? 'done' : 'idle', path: defaultPath, name: defaultName });
  const [detail, setDetail] = useState<string | null>(null);

  const choose = async (file: File | undefined) => {
    if (!file) return;
    setUpload({ state: 'uploading', path: '', name: file.name });
    setDetail(size(file.size));
    const ticket = await startSlidesUpload({ name: file.name, size: file.size });
    if ('error' in ticket) {
      setUpload({ state: 'error', path: '', name: '', error: ticket.error });
      return;
    }
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) {
      setUpload({ state: 'error', path: '', name: '', error: 'Uploads are not available right now.' });
      return;
    }
    const storage = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }).storage;
    const { error } = await storage.from(SLIDES_BUCKET).uploadToSignedUrl(ticket.path, ticket.token, file, { contentType: ticket.contentType });
    if (error) {
      setUpload({ state: 'error', path: '', name: '', error: 'The upload did not finish. Check your connection and choose the file again.' });
      return;
    }
    setUpload({ state: 'done', path: ticket.path, name: file.name });
  };

  const clear = () => {
    setUpload({ state: 'idle', path: '', name: '' });
    setDetail(null);
  };

  // Tell the form once the hidden fields hold a new file (or none), not on every render.
  const changes = useRef(onChange);
  useEffect(() => { changes.current = onChange; });
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    changes.current();
  }, [upload.path]);

  return (
    <div className="hk-slides">
      <input type="hidden" name="ideaSlidesPath" value={upload.path} />
      <input type="hidden" name="ideaSlidesName" value={upload.name} />
      {upload.state === 'done' ? (
        <div className="hk-slides-file">
          <FileText size={18} aria-hidden="true" />
          <span><b>{upload.name}</b>{detail && <small> · {detail}</small>} <small>· uploaded</small></span>
          <button type="button" onClick={clear} aria-label={`Remove ${upload.name}`}><X size={16} aria-hidden="true" /> Remove</button>
        </div>
      ) : (
        <label className="join-file hk-slides-pick" htmlFor="ideaSlides" data-busy={upload.state === 'uploading' || undefined}>
          <FileText size={18} aria-hidden="true" />
          <span>
            {upload.state === 'uploading'
              ? `Uploading ${upload.name}…`
              : saved
                ? `Saved: ${saved}. Choose a file to replace it.`
                : 'Choose a PDF or PowerPoint file, up to 10 MB'}
          </span>
          <input id="ideaSlides" type="file" accept=".pdf,.ppt,.pptx,application/pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation"
            disabled={upload.state === 'uploading'} aria-describedby={describedBy}
            onChange={(event) => { void choose(event.target.files?.[0]); event.target.value = ''; }} />
        </label>
      )}
      {upload.state === 'error' && upload.error && <p className="join-error" role="alert">{upload.error}</p>}
    </div>
  );
}
