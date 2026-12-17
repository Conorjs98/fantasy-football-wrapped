import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Share,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { StoryShare } from './StoryShare';
import { soundEngine } from '../utils/sound';
import type { ShareCardSpec } from '../utils/posterCanvas';

export interface StorySlideConfig {
  id: string;
  label: string;
  durationMs: number | null;
  award?: { category: string; recipient: string; photo: string | null; stat: string; unit: string };
  lightChrome?: boolean;
  ambientColor?: string;
  portalColor?: string;
  shareCard?: ShareCardSpec;
  render: () => React.ReactNode;
}

interface StoryEngineProps {
  scope: string;
  slides: StorySlideConfig[];
  headerTitle: string;
  headerSubtitle: string;
  headerAvatar: string | null;
  leagueName: string;
  seasonLabel: string;
  onClose: () => void;
  onSlideChange?: (index: number) => void;
}

function Page({ slide, first }: { slide: StorySlideConfig; first: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const page = ref.current!;
    const content = page.firstElementChild as HTMLElement;
    function fit() {
      const box = page.parentElement!;
      const h = box.clientHeight;
      if (!h) return;
      let scale = 1;
      for (let n = 0; n < 6; n++) {
        page.style.width = `${100 / scale}%`;
        page.style.height = `${h / scale}px`;
        const needed = content.scrollHeight;
        if (needed <= h / scale + 1 || scale <= 0.78) break;
        scale = Math.max(0.78, Math.min(scale - 0.02, h / (needed + 10)));
      }
      page.style.transform = `scale(${scale})`;
    }
    const observer = new ResizeObserver(fit);
    observer.observe(page.parentElement!);
    const contentObserver = new MutationObserver((changes) => {
      if (changes.some((change) => change.type === 'childList')) fit();
    });
    contentObserver.observe(content, { childList: true, subtree: true });
    fit();
    let active = true;
    document.fonts.ready.then(() => {
      if (active) fit();
    });
    return () => {
      active = false;
      observer.disconnect();
      contentObserver.disconnect();
    };
  }, [slide]);
  return (
    <div ref={ref} data-first={first} data-page={slide.id} className="story-page origin-top-left">
      {slide.render()}
    </div>
  );
}

export function StoryEngine({
  scope,
  slides,
  headerTitle,
  headerSubtitle,
  headerAvatar,
  leagueName,
  seasonLabel,
  onClose,
  onSlideChange,
}: StoryEngineProps) {
  const [currentIndex, setCurrentIndex] = useState(() => {
    const id = new URLSearchParams(window.location.search).get('slide');
    return Math.max(0, slides.findIndex((s) => s.id === id));
  });

  useEffect(() => {
    const url = new URL(location.href);
    if (url.searchParams.has('slide') && url.searchParams.get('slide') !== slides[currentIndex]?.id) {
      url.searchParams.delete('slide');
      history.replaceState({}, '', url);
    }
  }, [currentIndex, slides]);

  const stage = useRef<HTMLDivElement>(null);
  const [shareSpec, setShareSpec] = useState<ShareCardSpec | null>(null);
  const [wiping, setWiping] = useState(false);
  const wipeTimerRef = useRef<number | null>(null);

  const currentSlide = slides[currentIndex] || slides[0];
  const nextSlide = currentIndex < slides.length - 1 ? slides[currentIndex + 1] : null;
  const nextPortalColor = nextSlide ? nextSlide.portalColor || nextSlide.ambientColor || '#00CEB8' : null;

  function openShare() {
    if (currentSlide.shareCard) {
      setShareSpec(currentSlide.shareCard);
      return;
    }
    setShareSpec({
      kind: 'stat',
      filename: `sleeper-wrapped-${scope}-${currentSlide.id}.png`,
      accent: currentSlide.ambientColor || '#00CEB8',
      kicker: currentSlide.label,
      title: headerTitle,
      subtitle: headerSubtitle,
      avatar: headerAvatar,
      leagueName,
      seasonLabel,
    });
  }

  const [direction, setDirection] = useState(1);
  const progressRef = useRef<HTMLDivElement>(null);
  const setProgress = (value: number) => {
    if (progressRef.current) progressRef.current.style.transform = `scaleX(${value})`;
  };
  const [hidden, setHidden] = useState(document.hidden);
  useEffect(() => {
    const update = () => {
      lastFrameRef.current = null;
      setHidden(document.hidden);
    };
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);

  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [holding, setHolding] = useState(false);
  const reducedMotion = useReducedMotion();
  const [soundOn, setSoundOn] = useState(() => soundEngine.isEnabled());

  useEffect(() => soundEngine.subscribe(setSoundOn), []);
  useEffect(() => {
    soundEngine.enterStory();
    return () => {
      soundEngine.leaveStory();
      if (wipeTimerRef.current) window.clearTimeout(wipeTimerRef.current);
    };
  }, []);

  const pointerDownTimeRef = useRef(0);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);
  const lastFrameRef = useRef<number | null>(null);

  const isLight = Boolean(currentSlide?.lightChrome);
  const effectivePaused = !!shareSpec || hidden || paused || holding || wiping || currentSlide?.durationMs === null;

  const commitSlide = useCallback(
    (nextIdx: number, dir: number) => {
      setDirection(dir);
      setCurrentIndex(nextIdx);
      lastFrameRef.current = null;
      elapsedRef.current = 0;
      setProgress(0);
      if (nextIdx === slides.length - 2 || nextIdx === slides.length - 1) {
        soundEngine.playReveal();
      } else {
        soundEngine.playSlideAdvance(nextIdx);
      }
      onSlideChange?.(nextIdx);
    },
    [slides.length, onSlideChange]
  );

  const goTo = useCallback(
    (nextIdx: number, usePortal = false) => {
      if (wiping) return;
      if (nextIdx < 0) {
        lastFrameRef.current = null;
        elapsedRef.current = 0;
        setProgress(0);
        return;
      }
      if (nextIdx >= slides.length) return;
      const forward = nextIdx > currentIndex;

      if (usePortal && forward && !reducedMotion && nextIdx === currentIndex + 1 && nextPortalColor) {
        setWiping(true);
        wipeTimerRef.current = window.setTimeout(() => {
          setWiping(false);
          commitSlide(nextIdx, 1);
        }, 310);
        return;
      }
      commitSlide(nextIdx, forward ? 1 : -1);
    },
    [wiping, currentIndex, slides.length, reducedMotion, nextPortalColor, commitSlide]
  );

  const goNext = useCallback(() => {
    if (currentIndex < slides.length - 1) goTo(currentIndex + 1, true);
  }, [currentIndex, slides.length, goTo]);

  const goPrev = useCallback(() => {
    if (currentIndex > 0) goTo(currentIndex - 1, false);
    else {
      lastFrameRef.current = null;
      elapsedRef.current = 0;
      setProgress(0);
    }
  }, [currentIndex, goTo]);

  useEffect(() => {
    const duration = currentSlide?.durationMs;
    if (!duration || effectivePaused) {
      lastFrameRef.current = null;
      return;
    }
    let rafId = 0;
    const tick = (now: number) => {
      if (lastFrameRef.current === null) lastFrameRef.current = now;
      const delta = now - lastFrameRef.current;
      lastFrameRef.current = now;
      elapsedRef.current += delta;

      const pct = Math.min(elapsedRef.current / duration, 1);
      setProgress(pct);
      if (pct >= 1) {
        if (currentIndex < slides.length - 1) goNext();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [currentIndex, currentSlide?.durationMs, effectivePaused, goNext, slides.length]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (shareSpec || (e.target instanceof Element && e.target.closest('select, dialog'))) return;
      if ((e.key === 'Enter' || e.key === ' ') && e.target instanceof Element && e.target.closest('button,a,input,select'))
        return;
      if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, onClose, shareSpec]);

  const isInteractiveTarget = (target: EventTarget | null): boolean => {
    if (!(target instanceof Element)) return false;
    return Boolean(target.closest('button, a, input, select, [data-no-story-tap="true"]'));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.target instanceof Element && e.target.closest('[aria-label^="Replay Week"],[data-pause]')) setPaused(true);
    if (isInteractiveTarget(e.target)) return;
    pointerDownTimeRef.current = Date.now();
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
    holdTimerRef.current = window.setTimeout(() => setHolding(true), 180);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    const wasHolding = holding;
    setHolding(false);
    if (isInteractiveTarget(e.target) || !pointerStartRef.current) {
      pointerStartRef.current = null;
      return;
    }
    const dx = e.clientX - pointerStartRef.current.x;
    const dy = e.clientY - pointerStartRef.current.y;
    const elapsed = Date.now() - pointerDownTimeRef.current;
    pointerStartRef.current = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) goNext();
      else goPrev();
      return;
    }
    if (!wasHolding && elapsed < 260 && Math.abs(dx) < 18 && Math.abs(dy) < 18) {
      const rect = e.currentTarget.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / rect.width;
      if (relX < 0.28) goPrev();
      else goNext();
    }
  };

  const handlePointerCancel = () => {
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHolding(false);
    pointerStartRef.current = null;
  };

  const awardCount = slides.filter((s) => s.award).length;
  const awardNumber = slides.slice(0, currentIndex + 1).filter((s) => s.award).length;
  const chromeText = isLight ? 'text-[#0B1221]' : 'text-[#F4F7FC]';
  const chromeSub = isLight ? 'text-[#0B1221]/65' : 'text-[#B5C6E0]';
  const chromeBtn = isLight
    ? 'bg-[#0B1221]/10 hover:bg-[#0B1221]/20 text-[#0B1221] border border-[#0B1221]/20'
    : 'bg-[#141F35] hover:bg-[#1D2D4D] text-[#F4F7FC] border border-[#26395E]';
  const trackBg = isLight ? 'bg-[#0B1221]/18' : 'bg-white/22';
  const completedBg = isLight ? 'bg-[#0B1221]' : 'bg-[#F4F7FC]';
  const trackFill = isLight ? 'bg-[#0B1221]' : 'bg-[#00CEB8]';

  const showPortalButton = Boolean(nextPortalColor && currentSlide.durationMs !== null);

  return (
    <div className="relative flex h-[100dvh] w-full select-none items-center justify-center overflow-hidden bg-[#070C17]">
      <button
        type="button"
        aria-label="Previous slide"
        onClick={goPrev}
        disabled={currentIndex === 0}
        className="z-30 mr-5 hidden h-12 w-12 items-center justify-center rounded-full border-2 border-[#26395E] bg-[#141F35] text-white transition hover:border-[#00CEB8] disabled:opacity-20 sm:flex"
      >
        <ChevronLeft className="h-6 w-6" />
      </button>

      <div
        ref={stage}
        data-scope={scope}
        onFocusCapture={(e) => {
          if (e.target.closest('[data-pause]')) setPaused(true);
        }}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onPointerLeave={handlePointerCancel}
        className="story-stage relative h-[100dvh] w-full overflow-hidden bg-[#0B1221] sm:h-[min(850px,93dvh)] sm:w-[min(420px,92vw)] sm:rounded-[32px] sm:border-2 sm:border-[#26395E] sm:shadow-[0_28px_80px_rgba(2,6,16,0.92)]"
      >
        <AnimatePresence initial={false} mode="sync" custom={direction}>
          <motion.div
            key={currentSlide.id}
            custom={direction}
            initial={reducedMotion ? false : { opacity: 0, y: direction > 0 ? 14 : -14 }}
            animate={{ opacity: 1, y: 0, zIndex: 2 }}
            exit={
              reducedMotion
                ? { opacity: 0, transition: { duration: 0 } }
                : { opacity: 0, zIndex: 1, pointerEvents: 'none' }
            }
            transition={{ duration: reducedMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 h-full w-full"
          >
            <Page slide={currentSlide} first={currentIndex === 0} />
          </motion.div>
        </AnimatePresence>

        {/* Top Chrome */}
        <motion.div
          animate={{ opacity: holding ? 0.15 : 1 }}
          transition={{ duration: 0.2 }}
          className="pt-safe pointer-events-none absolute inset-x-0 top-0 z-30 px-3.5"
        >
          <div className="mb-3 flex gap-1.5">
            {slides.map((s, idx) => {
              const active = idx === currentIndex;
              const timed = !paused && s.durationMs !== null;
              return (
                <button
                  key={s.id}
                  type="button"
                  data-no-story-tap="true"
                  aria-label={`Jump to ${s.label}`}
                  onClick={() => goTo(idx, false)}
                  aria-current={active ? 'step' : undefined}
                  className={`story-segment pointer-events-auto h-[3.5px] flex-1 cursor-pointer overflow-hidden rounded-full ${trackBg}`}
                >
                  {active ? (
                    <div
                      ref={timed ? progressRef : null}
                      className={`h-full w-full origin-left rounded-full ${trackFill}`}
                      style={{ transform: timed ? 'scaleX(0)' : 'scaleX(1)' }}
                    />
                  ) : (
                    <div className={`h-full rounded-full ${idx < currentIndex ? completedBg + ' w-full' : 'w-0'}`} />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="story-header flex min-w-0 items-center gap-2.5">
              {headerAvatar && (
                <img
                  src={headerAvatar}
                  alt={headerTitle}
                  crossOrigin={headerAvatar.includes('sleepercdn.com') ? 'anonymous' : undefined}
                  className={`h-8 w-8 shrink-0 rounded-[10px] border-2 object-cover ${
                    isLight ? 'border-[#0B1221]' : 'border-[#00CEB8]'
                  }`}
                />
              )}
              <div className="min-w-0">
                <div className={`truncate font-display text-xs font-black leading-tight ${chromeText}`}>
                  {headerTitle}
                </div>
                <div className={`truncate font-mono-stat text-[10px] font-bold uppercase tracking-wider ${chromeSub}`}>
                  {currentSlide.award
                    ? `League Honors · ${awardNumber} of ${awardCount}`
                    : `${currentIndex + 1}/${slides.length} · ${currentSlide.label}`}
                </div>
              </div>
            </div>

            <div className="story-tools pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                data-no-story-tap="true"
                aria-label="Share slide as image"
                title="Share slide as image"
                onClick={openShare}
                className={`flex h-8 w-8 items-center justify-center rounded-full transition ${chromeBtn}`}
              >
                <Share className="h-3.5 w-3.5" />
              </button>
              {currentSlide.durationMs !== null && (
                <button
                  type="button"
                  data-no-story-tap="true"
                  aria-label={paused ? 'Play story' : 'Pause story'}
                  onClick={() => setPaused((p) => !p)}
                  className={`flex h-8 w-8 items-center justify-center rounded-full transition ${chromeBtn}`}
                >
                  {paused ? <Play className="h-3.5 w-3.5 fill-current" /> : <Pause className="h-3.5 w-3.5" />}
                </button>
              )}
              <button
                type="button"
                data-no-story-tap="true"
                aria-label={soundOn ? 'Mute sound' : 'Unmute sound'}
                title={soundOn ? 'Mute theme music' : 'Play theme music'}
                onClick={() => setSoundOn(soundEngine.toggle())}
                className={`relative flex h-8 w-8 items-center justify-center rounded-full transition ${
                  soundOn
                    ? isLight
                      ? 'border border-[#0B1221] bg-[#0B1221] text-[#00CEB8]'
                      : 'border border-[#00CEB8] bg-[#00CEB8] text-[#0B1221]'
                    : chromeBtn
                }`}
              >
                {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                {!soundOn && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#00CEB8] ring-2 ring-[#0B1221]"
                  />
                )}
              </button>
              <button
                type="button"
                data-no-story-tap="true"
                aria-label="Back to league picker"
                onClick={onClose}
                className={`flex h-8 w-8 items-center justify-center rounded-full transition ${chromeBtn}`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </motion.div>

        {/* Signature Corner Portal Square Wipe */}
        {showPortalButton && nextPortalColor && (
          <button
            type="button"
            data-no-story-tap="true"
            aria-label={`Next: ${nextSlide?.label || 'slide'}`}
            onClick={goNext}
            className={`absolute bottom-4 right-4 z-30 h-10 w-10 -rotate-6 rounded-[11px] border-2 border-[#0B1221] transition-transform hover:scale-110 ${
              wiping ? 'portal-wipe-active' : ''
            }`}
            style={{
              backgroundColor: nextPortalColor,
              boxShadow: isLight ? '3px 3px 0 #0B1221' : '3px 3px 0 #00CEB8',
            }}
          />
        )}

        {currentIndex === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: holding ? 0 : 0.85 }}
            transition={{ delay: 0.65, duration: 0.4 }}
            className="pb-safe pointer-events-none absolute inset-x-0 bottom-2 z-20 flex justify-center pr-12"
          >
            <span
              className={`rounded-full px-3.5 py-1 font-mono-stat text-[10px] font-bold uppercase tracking-[0.16em] ${
                isLight
                  ? 'border border-[#0B1221]/25 bg-[#0B1221] text-[#00CEB8]'
                  : 'border border-[#26395E] bg-[#141F35] text-[#F4F7FC]'
              }`}
            >
              Tap right to continue · Hold to pause
            </span>
          </motion.div>
        )}

        <span className="sr-only">{headerSubtitle}</span>
      </div>

      {shareSpec && <StoryShare spec={shareSpec} onClose={() => setShareSpec(null)} />}

      <button
        type="button"
        aria-label="Next slide"
        onClick={goNext}
        disabled={currentIndex === slides.length - 1}
        className="z-30 ml-5 hidden h-12 w-12 items-center justify-center rounded-full border-2 border-[#26395E] bg-[#141F35] text-white transition hover:border-[#00CEB8] disabled:opacity-20 sm:flex"
      >
        <ChevronRight className="h-6 w-6" />
      </button>
    </div>
  );
}
