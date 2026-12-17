import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { HubTab, LeagueDataset, ManagerData, WrappedBundle } from './types';
import { fetchFullLeague } from './engine/sleeperApi';
import { computeWrappedBundle } from './engine/computeLeague';
import { applyCustomCopy, loadSavedCustomCopy } from './engine/byollm';
import { HomeGate } from './components/HomeGate';
import { LandingPicker } from './components/LandingPicker';
import { StoryEngine } from './components/StoryEngine';
import { buildManagerSlides } from './components/ManagerSlides';
import { buildLeagueReelSlides } from './components/LeagueReelSlides';
import { ManagerProfileHub } from './components/ManagerProfileHub';
import { DraftRoom } from './components/DraftRoom';
import { Multiverse } from './components/Multiverse';
import { LeagueHub } from './components/LeagueHub';
import { CustomCopyModal } from './components/CustomCopyModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { soundEngine } from './utils/sound';
import {
  trackEvent,
  trackLeagueError,
  trackLeagueLoaded,
  type LeagueEntrySource,
} from './utils/metrics';

const DEFAULT_TITLE = 'Fantasy Football Wrapped for Sleeper';
const LEAGUE_ID_RE = /^\d{10,22}$/;

type HistorySyncMode = 'push' | 'replace';

type AppView =
  | { kind: 'landing' }
  | { kind: 'draft'; rosterId: number | null }
  | { kind: 'multiverse'; rosterId: number | null }
  | { kind: 'manager'; rosterId: number; initialSlide?: string }
  | { kind: 'profile'; rosterId: number }
  | { kind: 'league-reel'; initialSlide?: string }
  | { kind: 'hub'; tab: HubTab; medianMode?: boolean };

function getViewKey(view: AppView): string {
  switch (view.kind) {
    case 'landing':
      return 'landing';
    case 'draft':
      return `draft:${view.rosterId ?? 'all'}`;
    case 'multiverse':
      return `multiverse:${view.rosterId ?? 'all'}`;
    case 'manager':
      return `manager:${view.rosterId}:${view.initialSlide ?? ''}`;
    case 'profile':
      return `profile:${view.rosterId}`;
    case 'league-reel':
      return `reel:${view.initialSlide ?? ''}`;
    case 'hub':
      return `hub:${view.tab}`;
  }
}

function resolveViewFromUrl(dataset: LeagueDataset): AppView {
  if (typeof window === 'undefined') return { kind: 'landing' };
  const params = new URLSearchParams(window.location.search);
  const viewParam = params.get('view');
  const teamParam = params.get('team')?.toLowerCase().trim();
  const slideParam = params.get('slide') || undefined;

  if (viewParam === 'draft') {
    return { kind: 'draft', rosterId: dataset.managers.find((m) => m.slug === teamParam)?.rosterId ?? null };
  }
  if (teamParam) {
    const match = dataset.managers.find(
      (m) =>
        m.slug === teamParam ||
        String(m.rosterId) === teamParam ||
        m.displayName.toLowerCase() === teamParam
    );
    if (match) {
      if (viewParam === 'multiverse') return { kind: 'multiverse', rosterId: match.rosterId };
      if (viewParam === 'profile') return { kind: 'profile', rosterId: match.rosterId };
      return { kind: 'manager', rosterId: match.rosterId, initialSlide: slideParam };
    }
  }
  if (viewParam === 'multiverse') return { kind: 'multiverse', rosterId: null };
  if (viewParam === 'reel') return { kind: 'league-reel', initialSlide: slideParam };
  if (viewParam === 'power' || viewParam === 'trades') {
    return { kind: 'hub', tab: viewParam, medianMode: viewParam === 'power' && params.get('mode') === 'median' };
  }
  if (viewParam === 'awards') return { kind: 'hub', tab: 'awards' };
  if (viewParam === 'standings') {
    return { kind: 'hub', tab: 'standings', medianMode: params.get('mode') === 'median' };
  }
  return { kind: 'landing' };
}

function syncUrl(
  leagueId: string | null,
  dataset: LeagueDataset | null,
  view: AppView,
  mode: HistorySyncMode = 'replace'
) {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  url.searchParams.delete('team');
  url.searchParams.delete('view');
  url.searchParams.delete('mode');
  if (!leagueId || !dataset) {
    url.searchParams.delete('league');
    url.searchParams.delete('slide');
  } else {
    url.searchParams.set('league', leagueId);
    if ((view.kind === 'manager' || view.kind === 'league-reel') && view.initialSlide) {
      url.searchParams.set('slide', view.initialSlide);
    } else {
      url.searchParams.delete('slide');
    }
    if (view.kind === 'draft') url.searchParams.set('view', 'draft');
    if (view.kind === 'multiverse') url.searchParams.set('view', 'multiverse');
    if (view.kind === 'profile') url.searchParams.set('view', 'profile');
    if (view.kind === 'manager' || view.kind === 'profile' || view.kind === 'multiverse' || view.kind === 'draft') {
      const m = dataset.managers.find((x) => x.rosterId === view.rosterId);
      if (m) url.searchParams.set('team', m.slug);
    } else if (view.kind === 'league-reel') {
      url.searchParams.set('view', 'reel');
    } else if (view.kind === 'hub') {
      url.searchParams.set('view', view.tab);
      if ((view.tab === 'standings' || view.tab === 'power') && view.medianMode) {
        url.searchParams.set('mode', 'median');
      }
    }
  }
  const nextHref = url.toString();
  if (nextHref === window.location.href) return;
  if (mode === 'push') {
    window.history.pushState({}, '', nextHref);
  } else {
    window.history.replaceState({}, '', nextHref);
  }
}

function AppContent() {
  const [baseBundle, setBaseBundle] = useState<WrappedBundle | null>(null);
  const [bundle, setBundle] = useState<WrappedBundle | null>(null);
  const [loadingStep, setLoadingStep] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [view, setView] = useState<AppView>({ kind: 'landing' });
  const [lastTeam, setLastTeam] = useState<number | null>(null);
  const [customizeOpen, setCustomizeOpen] = useState(false);

  const historyModeRef = useRef<HistorySyncMode>('replace');
  const bundleRef = useRef<WrappedBundle | null>(null);
  const loadReqRef = useRef(0);
  const lastTrackedViewRef = useRef<string | null>(null);

  useEffect(() => {
    bundleRef.current = bundle;
  }, [bundle]);

  const navigate = useCallback((nextView: AppView, mode: HistorySyncMode = 'push') => {
    historyModeRef.current = mode;
    setView(nextView);
  }, []);

  const loadLeague = useCallback(
    async (
      leagueId: string,
      preserveUrlView = false,
      historyMode: HistorySyncMode = preserveUrlView ? 'replace' : 'push',
      source: LeagueEntrySource = 'url'
    ) => {
      const reqId = ++loadReqRef.current;
      setLoadError(null);
      setLoadingStep('Connecting to Sleeper...');
      try {
        const raw = await fetchFullLeague(leagueId, (step) => {
          if (reqId === loadReqRef.current) setLoadingStep(step);
        });
        if (reqId !== loadReqRef.current) return;
        setLoadingStep('Calculating schedule luck, trade replays, and roasts...');
        const computed = computeWrappedBundle(raw);
        setBaseBundle(computed);

        const savedCustom = loadSavedCustomCopy(leagueId);
        const finalBundle = savedCustom ? applyCustomCopy(computed, savedCustom).bundle : computed;
        historyModeRef.current = historyMode;
        setBundle(finalBundle);
        document.title = `${finalBundle.dataset.league.name} · ${finalBundle.dataset.league.season} Fantasy Wrapped`;
        trackLeagueLoaded(finalBundle.dataset, source);

        setView(preserveUrlView ? resolveViewFromUrl(finalBundle.dataset) : { kind: 'landing' });
      } catch (err) {
        if (reqId !== loadReqRef.current) return;
        const msg = (err as Error).message || 'Could not load this league.';
        trackLeagueError(leagueId, msg);
        setLoadError(msg);
        setBaseBundle(null);
        setBundle(null);
      } finally {
        if (reqId === loadReqRef.current) {
          setLoadingStep(null);
        }
      }
    },
    []
  );

  useEffect(() => {
    const initialLeague = new URLSearchParams(window.location.search).get('league')?.trim();
    if (initialLeague && LEAGUE_ID_RE.test(initialLeague)) {
      void loadLeague(initialLeague, true, 'replace', 'url');
    }
  }, [loadLeague]);

  useEffect(() => {
    const handlePopState = () => {
      const nextLeague = new URLSearchParams(window.location.search).get('league')?.trim() || null;
      setCustomizeOpen(false);
      if (!nextLeague || !LEAGUE_ID_RE.test(nextLeague)) {
        loadReqRef.current += 1;
        historyModeRef.current = 'replace';
        setLoadError(null);
        setLoadingStep(null);
        setBaseBundle(null);
        setBundle(null);
        setView({ kind: 'landing' });
        document.title = DEFAULT_TITLE;
        return;
      }

      const currentBundle = bundleRef.current;
      if (currentBundle && currentBundle.dataset.league.id === nextLeague) {
        historyModeRef.current = 'replace';
        setView(resolveViewFromUrl(currentBundle.dataset));
        return;
      }

      void loadLeague(nextLeague, true, 'replace', 'url');
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [loadLeague]);

  useEffect(() => {
    if (!bundle) return;
    if (view.kind === 'manager' || view.kind === 'profile' || view.kind === 'multiverse') {
      setLastTeam(view.rosterId);
    }
    const mode = historyModeRef.current;
    historyModeRef.current = 'replace';
    syncUrl(bundle.dataset.league.id, bundle.dataset, view, mode);
    window.scrollTo(0, 0);

    if (view.kind !== 'landing') {
      const viewLabel = view.kind === 'hub' ? `hub:${view.tab}` : view.kind;
      const trackKey = `${bundle.dataset.league.id}:${getViewKey(view)}`;
      if (lastTrackedViewRef.current !== trackKey) {
        lastTrackedViewRef.current = trackKey;
        trackEvent({
          event: 'view_opened',
          leagueId: bundle.dataset.league.id,
          season: bundle.dataset.league.season,
          detail: viewLabel,
        });
      }
    }
  }, [bundle, view]);

  const openManager = useCallback(
    (manager: ManagerData, initialSlide?: string) => {
      soundEngine.enterStory();
      soundEngine.playSlideAdvance(0);
      navigate({ kind: 'manager', rosterId: manager.rosterId, initialSlide }, 'push');
    },
    [navigate]
  );

  const openProfile = useCallback(
    (manager: ManagerData) => {
      soundEngine.unlock();
      soundEngine.playTap();
      navigate({ kind: 'profile', rosterId: manager.rosterId }, 'push');
    },
    [navigate]
  );

  const openLeagueReel = useCallback(
    (initialSlide?: string) => {
      soundEngine.enterStory();
      soundEngine.playSlideAdvance(0);
      navigate({ kind: 'league-reel', initialSlide }, 'push');
    },
    [navigate]
  );

  const openHub = useCallback(
    (tab: HubTab, medianMode?: boolean) => {
      soundEngine.unlock();
      soundEngine.playTap();
      navigate({ kind: 'hub', tab, medianMode }, 'push');
    },
    [navigate]
  );

  const goHome = useCallback(() => {
    soundEngine.playTap();
    navigate({ kind: 'landing' }, 'push');
  }, [navigate]);

  const switchLeague = useCallback(() => {
    soundEngine.playTap();
    loadReqRef.current += 1;
    historyModeRef.current = 'replace';
    setCustomizeOpen(false);
    setLoadError(null);
    setLoadingStep(null);
    setBaseBundle(null);
    setBundle(null);
    setView({ kind: 'landing' });
    syncUrl(null, null, { kind: 'landing' }, 'push');
    document.title = DEFAULT_TITLE;
  }, []);

  const activeManager =
    bundle && (view.kind === 'manager' || view.kind === 'profile')
      ? bundle.dataset.managers.find((m) => m.rosterId === view.rosterId) || null
      : null;

  const managerSlides = useMemo(() => {
    if (!bundle || !activeManager || view.kind !== 'manager') return [];
    return buildManagerSlides({
      manager: activeManager,
      bundle,
      onSwitchManager: goHome,
      onOpenProfile: () => openProfile(activeManager),
      onOpenRankings: () => openHub('power'),
      onOpenAwards: () => openHub('awards'),
      onOpenDraftRoom: (rosterId) => navigate({ kind: 'draft', rosterId }, 'push'),
    });
  }, [activeManager, bundle, goHome, navigate, openHub, openProfile, view.kind]);

  const leagueReelSlides = useMemo(() => {
    if (!bundle) return [];
    return buildLeagueReelSlides({
      bundle,
      onSelectManager: (m) => openManager(m),
      onOpenAwards: () => openHub('awards'),
      onOpenMedianRankings: () => openHub('power', true),
    });
  }, [bundle, openManager, openHub]);

  const renderContent = () => {
    if (!bundle || !baseBundle) {
      return (
        <HomeGate
          loadingStep={loadingStep}
          error={loadError}
          onSelectLeague={(id, source) => void loadLeague(id, false, 'push', source)}
        />
      );
    }

    const { dataset } = bundle;
    const seasonLabel = `FANTASY WRAPPED ${dataset.league.season} · ${dataset.league.weeksCovered}`;

    if (view.kind === 'draft') {
      return (
        <DraftRoom
          dataset={dataset}
          draft={bundle.draft}
          initial={dataset.managers.find((m) => m.rosterId === view.rosterId)}
          onHome={goHome}
          onOpenAwards={() => openHub('awards')}
          onBackToStory={(team) => openManager(team, `draft-${team.rosterId}`)}
        />
      );
    }

    if (view.kind === 'multiverse') {
      return (
        <Multiverse
          bundle={bundle}
          activeId={view.rosterId}
          onHome={goHome}
          onPick={(rosterId) => navigate({ kind: 'multiverse', rosterId }, 'push')}
        />
      );
    }

    if (view.kind === 'profile' && activeManager) {
      return (
        <ManagerProfileHub
          manager={activeManager}
          bundle={bundle}
          onSelectManager={(m) => openProfile(m)}
          onWatchStory={(m) => openManager(m)}
          onBackToLeague={goHome}
          onSwitchLeague={switchLeague}
          onOpenMultiverse={(rosterId) => navigate({ kind: 'multiverse', rosterId }, 'push')}
          onOpenDraft={(rosterId) => navigate({ kind: 'draft', rosterId }, 'push')}
          onOpenHub={(tab) => openHub(tab)}
        />
      );
    }

    if (view.kind === 'manager' && activeManager) {
      return (
        <StoryEngine
          key={`mgr-${activeManager.rosterId}-${view.initialSlide || ''}`}
          scope={activeManager.slug}
          slides={managerSlides}
          headerTitle={activeManager.teamName}
          headerSubtitle={`@${activeManager.displayName} ${dataset.league.season} Wrapped`}
          headerAvatar={activeManager.avatar}
          leagueName={dataset.league.name}
          seasonLabel={seasonLabel}
          onClose={goHome}
        />
      );
    }

    if (view.kind === 'league-reel') {
      return (
        <StoryEngine
          key={`league-reel-${view.initialSlide || ''}`}
          scope="league"
          slides={leagueReelSlides}
          headerTitle={dataset.league.name}
          headerSubtitle={`${dataset.league.season} Full League Highlight Reel`}
          headerAvatar={dataset.league.avatar}
          leagueName={dataset.league.name}
          seasonLabel={seasonLabel}
          onClose={goHome}
        />
      );
    }

    if (view.kind === 'hub') {
      return (
        <LeagueHub
          bundle={bundle}
          awards={leagueReelSlides.filter((slide) => slide.award)}
          tab={view.tab}
          onTab={(tab) => openHub(tab)}
          medianMode={Boolean(view.medianMode)}
          onMedianMode={(medianMode) => navigate({ kind: 'hub', tab: view.tab, medianMode }, 'replace')}
          onBack={goHome}
          onSelectManager={(m) => openManager(m)}
          onWatchAward={(slideId) => openLeagueReel(slideId)}
          onOpenDraft={() => navigate({ kind: 'draft', rosterId: null }, 'push')}
        />
      );
    }

    return (
      <>
        <LandingPicker
          onSwitchLeague={switchLeague}
          onOpenCustomize={() => setCustomizeOpen(true)}
          onMultiverse={() => navigate({ kind: 'multiverse', rosterId: lastTeam }, 'push')}
          chapterCount={leagueReelSlides.length}
          dataset={dataset}
          customCopyApplied={bundle.customCopyApplied}
          onSelectManager={(m) => openManager(m)}
          onOpenProfile={(m) => openProfile(m)}
          onPlayLeagueReel={() => openLeagueReel()}
          onOpenHub={(tab) => openHub(tab)}
        />
        {customizeOpen && (
          <CustomCopyModal
            bundle={bundle}
            baseBundle={baseBundle}
            onApply={(next) => {
              setBundle(next);
              if (next.customCopyApplied) {
                trackEvent({
                  event: 'ai_copy_applied',
                  leagueId: dataset.league.id,
                  season: dataset.league.season,
                });
              }
            }}
            onClose={() => setCustomizeOpen(false)}
          />
        )}
      </>
    );
  };

  const resetKey = `${bundle?.dataset.league.id ?? 'home'}:${getViewKey(view)}`;

  return (
    <ErrorBoundary resetKey={resetKey} onReset={switchLeague}>
      {renderContent()}
    </ErrorBoundary>
  );
}

export function App() {
  const [remountKey, setRemountKey] = useState(0);

  const handleFatalReset = useCallback(() => {
    syncUrl(null, null, { kind: 'landing' }, 'push');
    document.title = DEFAULT_TITLE;
    setRemountKey((k) => k + 1);
  }, []);

  return (
    <ErrorBoundary resetKey={remountKey} onReset={handleFatalReset}>
      <AppContent key={remountKey} />
    </ErrorBoundary>
  );
}

export default App;
