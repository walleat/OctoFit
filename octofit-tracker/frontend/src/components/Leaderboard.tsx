import { useCallback } from 'react';
import { apiEndpoints, getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type LeaderboardEntry = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const loadLeaderboard = useCallback(
    () => getJson<{ leaderboard: LeaderboardEntry[] }>(apiEndpoints.leaderboard).then(({ leaderboard }) => leaderboard),
    [],
  );

  return (
    <CapabilityCard<LeaderboardEntry>
      title="Leaderboard"
      description="Compare team point totals."
      emptyMessage="No leaderboard rankings yet."
      loadItems={loadLeaderboard}
      renderItem={(entry) => `${entry.rank}. ${entry.teamName}: ${entry.totalPoints} points`}
    />
  );
}
