import { useCallback } from 'react';
import { apiEndpoints, getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Workout = { title: string; reason?: string };

export default function Workouts() {
  const loadSuggestions = useCallback(
    () => getJson<{ suggestions: Workout[] }>(apiEndpoints.workoutSuggestions('mona@example.com')).then(({ suggestions }) => suggestions),
    [],
  );

  return (
    <CapabilityCard<Workout>
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      emptyMessage="No workout suggestions yet."
      loadItems={loadSuggestions}
      renderItem={(workout) => <>{workout.title}{workout.reason ? `: ${workout.reason}` : ''}</>}
    />
  );
}
