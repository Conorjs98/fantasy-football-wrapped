import { useCallback, useEffect, useMemo, useState } from 'react';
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
import { soundEngine } from './utils/sound';

type AppView =
  | { kind: 'landing' }
  | { kind: 'draft'; rosterId: number | null }
  | { kind: 'multiverse'; rosterId: number | null }
  | { kind: 'manager'; rosterId: number; initialSlide?: string }
  | { kind: 'profile'; rosterId: number }
  | { kind: 'league-reel'; initialSlide?: string }
  | { kind: 'hub'; tab: HubTab; medianMode?: boolean };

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

function syncUrl(leagueId: string | null, dataset: LeagueDataset | null, view: AppView) {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  url.searchParams.delete('team');
  url.searchParams.delete('view');
  url.searchParams.delete('mode');
  if (!leagueId || !dataset) {
    url.searchParams.delete('league');
    url.searchParams.delete('slide');
    window.history.replaceState({}, '', url.toString());
    return;
  }
  url.searchParams.set('league', leagueId);
  if (view.kind !== 'manager' && view.kind !== 'league-reel') {
    url.searchParams.delete('slide');
  } else if (view.initialSlide) {
    url.searchParams.set('slide', view.initialSlide);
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
  window.history.replaceState({}, '', url.toString());
}

export function App() {
  const [baseBundle, setBaseBundle] = useState<WrappedBundle | null>(null);
  const [bundle, setBundle] = useState<WrappedBundle | null>(null);
  const [loadingStep, setLoadingStep] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [view, setView] = useState<AppView>({ kind: 'landing' });
  const [lastTeam, setLastTeam] = useState<number | null>(null);
  const [customizeOpen, setCustomizeOpen] = useState(false);

  const loadLeague = useCallback(async (leagueId: string, preserveUrlView = false) => {
    setLoadError(null);
    setLoadingStep('Connecting to Sleeper...');
    try {
      const raw = await fetchFullLeague(leagueId, setLoadingStep);
      setLoadingStep('Calculating schedule luck, trade replays, and roasts...');
      const computed = computeWrappedBundle(raw);
      setBaseBundle(computed);

      const savedCustom = loadSavedCustomCopy(leagueId);
      const finalBundle = savedCustom ? applyCustomCopy(computed, savedCustom).bundle : computed;
      setBundle(finalBundle);
      document.title = `${finalBundle.dataset.league.name} · ${finalBundle.dataset.league.season} Fantasy Wrapped`;

      setView(preserveUrlView ? resolveViewFromUrl(finalBundle.dataset) : { kind: 'landing' });
    } catch (err) {
      setLoadError((err as Error).message || 'Could not load this league.');
      setBaseBundle(null);
      setBundle(null);
    } finally {
      setLoadingStep(null);
    }
  }, []);

  useEffect(() => {
    const initialLeague = new URLSearchParams(window.location.search).get('league')?.trim();
    if (initialLeague && /^\d{10,22}$/.test(initialLeague)) {
      loadLeague(initialLeague, true);
    }
  }, [loadLeague]);

  useEffect(() => {
    if (!bundle) return;
    if (view.kind === 'manager' || view.kind === 'profile' || view.kind === 'multiverse') {
      setLastTeam(view.rosterId);
    }
    syncUrl(bundle.dataset.league.id, bundle.dataset, view);
    window.scrollTo(0, 0);
  }, [bundle, view]);

  const openManager = useCallback((manager: ManagerData, initialSlide?: string) => {
    soundEngine.enterStory();
    soundEngine.playSlideAdvance(0);
    setView({ kind: 'manager', rosterId: manager.rosterId, initialSlide });
  }, []);

  const openProfile = useCallback((manager: ManagerData) => {
    soundEngine.unlock();
    soundEngine.playTap();
    setView({ kind: 'profile', rosterId: manager.rosterId });
  }, []);

  const openLeagueReel = useCallback((initialSlide?: string) => {
    soundEngine.enterStory();
    soundEngine.playSlideAdvance(0);
    setView({ kind: 'league-reel', initialSlide });
  }, []);

  const openHub = useCallback((tab: HubTab, medianMode?: boolean) => {
    soundEngine.unlock();
    soundEngine.playTap();
    setView({ kind: 'hub', tab, medianMode });
  }, []);

  const goHome = useCallback(() => {
    soundEngine.playTap();
    setView({ kind: 'landing' });
  }, []);

  const switchLeague = useCallback(() => {
    soundEngine.playTap();
    setBaseBundle(null);
    setBundle(null);
    setView({ kind: 'landing' });
    syncUrl(null, null, { kind: 'landing' });
    document.title = 'Fantasy Football Wrapped for Sleeper';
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
      onOpenDraftRoom: (rosterId) => setView({ kind: 'draft', rosterId }),
    });
  }, [activeManager, bundle, goHome, openHub, openProfile, view.kind]);

  const leagueReelSlides = useMemo(() => {
    if (!bundle) return [];
    return buildLeagueReelSlides({
      bundle,
      onSelectManager: (m) => openManager(m),
      onOpenAwards: () => openHub('awards'),
      onOpenMedianRankings: () => openHub('power', true),
    });
  }, [bundle, openManager, openHub]);

  if (!bundle || !baseBundle) {
    return <HomeGate loadingStep={loadingStep} error={loadError} onSelectLeague={(id) => loadLeague(id, false)} />;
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
        onPick={(rosterId) => setView({ kind: 'multiverse', rosterId })}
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
        onOpenMultiverse={(rosterId) => setView({ kind: 'multiverse', rosterId })}
        onOpenDraft={(rosterId) => setView({ kind: 'draft', rosterId })}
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
        onMedianMode={(medianMode) => setView({ kind: 'hub', tab: view.tab, medianMode })}
        onBack={goHome}
        onSelectManager={(m) => openManager(m)}
        onWatchAward={(slideId) => openLeagueReel(slideId)}
        onOpenDraft={() => setView({ kind: 'draft', rosterId: null })}
      />
    );
  }

  return (
    <>
      <LandingPicker
        onSwitchLeague={switchLeague}
        onOpenCustomize={() => setCustomizeOpen(true)}
        onMultiverse={() => setView({ kind: 'multiverse', rosterId: lastTeam })}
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
          onApply={(next) => setBundle(next)}
          onClose={() => setCustomizeOpen(false)}
        />
      )}
    </>
  );
}

export default App;
