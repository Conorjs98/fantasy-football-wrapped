import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Share, X } from 'lucide-react';
import { renderSlideCardBlob, type ShareCardSpec } from '../utils/posterCanvas';
import { trackEvent } from '../utils/metrics';

export function StoryShare({ spec, onClose }: { spec: ShareCardSpec; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [file, setFile] = useState<File>();
  const [error, setError] = useState('');
  const [attempt, retry] = useState(0);
  const [sharing, setSharing] = useState(false);
  const [preview, setPreview] = useState('');

  useEffect(() => {
    if (!file) return;
    const src = URL.createObjectURL(file);
    setPreview(src);
    return () => URL.revokeObjectURL(src);
  }, [file]);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    el.showModal();
    return () => {
      if (el.open) el.close();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setError('');
    setFile(undefined);
    renderSlideCardBlob(spec)
      .then((blob) => {
        if (!cancelled) {
          setFile(new File([blob], spec.filename, { type: 'image/png' }));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError('Could not render this card right now. Try again.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [spec, attempt]);

  const native = Boolean(file && typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] }));

  async function share() {
    if (!file || sharing) return;
    setSharing(true);
    try {
      await navigator.share({ files: [file] });
      trackEvent({ event: 'card_exported', detail: 'slide_share', format: 'story' });
      onClose();
    } catch (e) {
      if ((e as Error).name !== 'AbortError') {
        setError('Sharing is unavailable here. Save the image instead.');
      }
    } finally {
      setSharing(false);
    }
  }

  return createPortal(
    <dialog
      ref={dialog}
      aria-label="Share story image"
      className="image-sheet"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Share this slide</h2>
          <button
            autoFocus
            aria-label="Close share preview"
            onClick={onClose}
            className="rounded-full border border-[#0B1221]/20 bg-white p-2 text-[#0B1221]"
          >
            <X size={18} />
          </button>
        </div>
        {preview ? (
          <img src={preview} alt="Preview of this story slide" className="mx-auto rounded-xl border-2 border-[#0B1221]" />
        ) : (
          !error && (
            <p role="status" className="py-10 text-center font-mono-stat text-xs font-bold uppercase text-[#0B1221]/65">
              Preparing image...
            </p>
          )
        )}
        {error && (
          <p role="alert" className="text-center text-sm font-semibold text-[#0B1221]">
            {error}
          </p>
        )}
        {file && preview && (
          <div className="flex gap-2">
            {native && (
              <button disabled={sharing} onClick={share} className="share-action">
                <Share size={18} />
                Share image
              </button>
            )}
            <a
              className="share-action"
              download={file.name}
              href={preview}
              onClick={() => trackEvent({ event: 'card_exported', detail: 'slide_save', format: 'story' })}
            >
              <Download size={18} />
              Save image
            </a>
          </div>
        )}
        {error && !file && (
          <button className="share-action" onClick={() => retry((n) => n + 1)}>
            Try again
          </button>
        )}
        {file && !native && (
          <p className="text-center text-xs font-medium text-[#0B1221]/65">
            You can also press and hold the image to save it.
          </p>
        )}
      </div>
    </dialog>,
    document.body
  );
}
