import { useCallback } from 'react';
import { apiEndpoints, getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Team = { name: string; members: string[] };

export default function Teams() {
  const loadTeams = useCallback(
    () => getJson<{ teams: Team[] }>(apiEndpoints.teams).then(({ teams }) => teams),
    [],
  );

  return (
    <CapabilityCard<Team>
      title="Teams"
      description="Manage teams and members."
      emptyMessage="No teams yet."
      loadItems={loadTeams}
      renderItem={(team) => `${team.name} (${team.members.length} members)`}
    />
  );
}
