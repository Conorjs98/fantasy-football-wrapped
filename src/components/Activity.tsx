import { motion } from 'framer-motion';
import { Compare } from './PeerRanks';
import type { LeagueDataset, ManagerData } from '../types';

export function Activity({ team, dataset }: { team: ManagerData; dataset: LeagueDataset }) {
  const teams = dataset.managers;
  const { capabilities } = dataset.league;
  type MetricKey = 'moves' | 'trades' | 'failedWaivers' | 'faabUsed';
  const metrics: [MetricKey, string][] = [
    ['moves', 'Moves'],
    ...(capabilities.hasTrades ? ([['trades', 'Trades']] as [MetricKey, string][]) : []),
    ['failedWaivers', 'Failed claims'],
    ...(capabilities.hasFaab ? ([['faabUsed', 'FAAB spent']] as [MetricKey, string][]) : []),
  ];

  const median = (sortedDesc: number[]) => {
    if (!sortedDesc.length) return 0;
    const mid = Math.floor(sortedDesc.length / 2);
    const val = sortedDesc.length % 2 === 1 ? sortedDesc[mid] : (sortedDesc[mid - 1] + sortedDesc[mid]) / 2;
    return Math.round(val * 10) / 10;
  };

  return (
    <div className="sleeper-card activity relative rounded-[20px] p-3.5">
      <div className="activity-row font-mono-stat text-[10px] uppercase text-slate-400">
        <span>Activity</span>
        <span>You</span>
        <span>Median</span>
        <span>Rank</span>
      </div>
      {metrics.map(([key, label], idx) => {
        const values = teams.map((t) => t[key]).sort((a, b) => b - a);
        const v = team[key];
        const rank = values.indexOf(v) + 1;
        const tied = values.lastIndexOf(v) >= rank;
        const med = median(values);
        const maxVal = Math.max(1, values[0]);
        const prefix = key === 'faabUsed' ? '$' : '';
        return (
          <div key={key} className="activity-row">
            <span className="text-xs font-bold">{label}</span>
            <strong className="font-display text-lg text-[#3ae4cb]">
              {prefix}
              {v}
            </strong>
            <span className="font-mono-stat text-xs text-slate-300">
              {prefix}
              {med}
            </span>
            <b className="text-xs">
              {tied ? 'T' : '#'}
              {rank}
            </b>
            <div className="relative col-span-4 h-1 rounded-full bg-[#0b1426]">
              <motion.div
                className="absolute left-0 top-0 h-full rounded-full bg-gradient-to-r from-[#009789] to-[#2ce6c3]"
                initial={{ width: 0 }}
                animate={{ width: `${(100 * v) / maxVal}%` }}
                transition={{ duration: 0.62, delay: 0.18 + idx * 0.08 }}
              />
              <i
                style={{ left: `${(100 * med) / maxVal}%` }}
                className="absolute -top-[2px] h-2 w-[2px] rounded bg-white"
              />
            </div>
          </div>
        );
      })}
      <div className="mt-3 text-[10px] text-slate-400">
        {teams.length} teams • Most first • T = tied • {dataset.league.weeksCovered}
      </div>
      <Compare team={team} dataset={dataset} initial="moves" />
    </div>
  );
}
