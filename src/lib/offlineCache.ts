import { PILOT_CITIES, SEEDED_PROBLEMS } from '@/data/pilotCities';
import type { ProblemCard } from '@/types/solotravel';

export const OFFLINE_PLAYBOOK_KEY = 'solotravelhelp:playbook:v1';
export const OFFLINE_PLAYBOOK_VERSION = 1;

export interface OfflinePlaybookSnapshot {
  version: number;
  cachedAt: string;
  cityCount: number;
  problems: ProblemCard[];
}

export function saveOfflinePlaybook(
  storage: Pick<Storage, 'setItem'> | null | undefined,
  problems: ProblemCard[] = SEEDED_PROBLEMS,
  now: Date = new Date()
): OfflinePlaybookSnapshot | null {
  if (!storage) return null;

  const snapshot: OfflinePlaybookSnapshot = {
    version: OFFLINE_PLAYBOOK_VERSION,
    cachedAt: now.toISOString(),
    cityCount: PILOT_CITIES.length,
    problems,
  };

  try {
    storage.setItem(OFFLINE_PLAYBOOK_KEY, JSON.stringify(snapshot));
    return snapshot;
  } catch {
    return null;
  }
}

export function loadOfflinePlaybook(
  storage: Pick<Storage, 'getItem'> | null | undefined
): OfflinePlaybookSnapshot | null {
  if (!storage) return null;

  try {
    const raw = storage.getItem(OFFLINE_PLAYBOOK_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<OfflinePlaybookSnapshot>;
    if (
      parsed.version !== OFFLINE_PLAYBOOK_VERSION ||
      typeof parsed.cachedAt !== 'string' ||
      !Array.isArray(parsed.problems)
    ) {
      return null;
    }
    return {
      version: parsed.version,
      cachedAt: parsed.cachedAt,
      cityCount:
        typeof parsed.cityCount === 'number' ? parsed.cityCount : PILOT_CITIES.length,
      problems: parsed.problems as ProblemCard[],
    };
  } catch {
    return null;
  }
}
