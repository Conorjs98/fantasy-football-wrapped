import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, RotateCcw, Sparkles, X } from 'lucide-react';
import type { WrappedBundle } from '../types';
import {
  applyCustomCopy,
  buildFactSheetPrompt,
  parseCustomCopyJson,
  saveCustomCopy,
} from '../engine/byollm';

export function CustomCopyModal({
  bundle,
  baseBundle,
  onApply,
  onClose,
}: {
  bundle: WrappedBundle;
  baseBundle: WrappedBundle;
  onApply: (next: WrappedBundle) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState(false);
  const [pasted, setPasted] = useState('');
  const [status, setStatus] = useState<{ kind: 'ok' | 'err'; msg: string } | null>(null);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    el.showModal();
    return () => {
      if (el.open) el.close();
    };
  }, []);

  async function handleCopyPrompt() {
    const prompt = buildFactSheetPrompt(baseBundle);
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2600);
    } catch {
      setStatus({ kind: 'err', msg: 'Clipboard blocked. Allow clipboard access and try again.' });
    }
  }

  function handleImport() {
    try {
      const parsed = parseCustomCopyJson(pasted);
      const { bundle: updated, appliedFields, rejectedFields } = applyCustomCopy(baseBundle, parsed);
      if (appliedFields === 0) {
        setStatus({ kind: 'err', msg: 'No valid copy fields matched this league. Check the JSON format.' });
        return;
      }
      saveCustomCopy(baseBundle.dataset.league.id, parsed);
      onApply(updated);
      setStatus({
        kind: 'ok',
        msg: `Applied ${appliedFields} custom lines.${rejectedFields ? ` Kept built-in copy for ${rejectedFields} lines with unverified numbers.` : ''}`,
      });
    } catch (e) {
      setStatus({ kind: 'err', msg: (e as Error).message });
    }
  }

  function handleReset() {
    saveCustomCopy(baseBundle.dataset.league.id, null);
    onApply(baseBundle);
    setPasted('');
    setStatus({ kind: 'ok', msg: 'Restored built-in roasts.' });
  }

  return createPortal(
    <dialog
      ref={dialog}
      aria-label="Customize roasts with your own AI"
      className="image-sheet max-w-[440px] p-0"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex flex-col gap-3.5 p-4 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles size={18} className="text-[#00CEB8]" />
            <h2 className="font-display text-lg font-bold">Customize roasts (free BYO AI)</h2>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="rounded-full bg-white/10 p-2"
          >
            <X size={18} />
          </button>
        </div>

        <p className="text-xs leading-relaxed text-slate-300">
          Want inside jokes from your league chat? Copy this league&apos;s verified fact sheet, paste it into ChatGPT or
          Claude (add any inside jokes you want), and paste the JSON response back here. Numbers are checked before
          anything appears.
        </p>

        <button
          type="button"
          onClick={handleCopyPrompt}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#00CEB8] py-3 font-display text-sm font-extrabold text-[#0B1120] transition hover:brightness-105"
        >
          {copied ? <Check size={16} /> : <Copy size={16} />}
          {copied ? 'Fact sheet prompt copied' : '1. Copy Fact Sheet Prompt'}
        </button>

        <div>
          <label htmlFor="byollm-json" className="mb-1.5 block font-mono-stat text-[10px] uppercase text-slate-400">
            2. Paste ChatGPT / Claude JSON response
          </label>
          <textarea
            id="byollm-json"
            rows={5}
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            placeholder='{"managers": {"1": {"archetype": "...", ...}}}'
            className="w-full rounded-xl border border-white/15 bg-[#0e1729] p-3 font-mono-stat text-xs text-slate-100 placeholder:text-slate-500 focus:border-[#00CEB8] focus:outline-none"
          />
        </div>

        {status && (
          <p
            role="status"
            className={`rounded-xl px-3 py-2 text-xs font-semibold ${
              status.kind === 'ok' ? 'bg-[#00CEB8]/15 text-[#2ce6c3]' : 'bg-[#FF5A79]/15 text-[#ff8aa1]'
            }`}
          >
            {status.msg}
          </p>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            disabled={!pasted.trim()}
            onClick={handleImport}
            className="flex-1 rounded-xl bg-white/14 py-2.5 font-display text-sm font-bold text-white transition hover:bg-white/20 disabled:opacity-40"
          >
            Apply custom copy
          </button>
          {bundle.customCopyApplied && (
            <button
              type="button"
              onClick={handleReset}
              className="flex items-center gap-1.5 rounded-xl border border-white/15 px-3 py-2.5 text-xs font-bold text-slate-300 hover:text-white"
            >
              <RotateCcw size={14} />
              Reset
            </button>
          )}
        </div>
      </div>
    </dialog>,
    document.body
  );
}
