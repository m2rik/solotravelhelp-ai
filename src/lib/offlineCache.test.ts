import { describe, expect, it } from 'vitest';
import {
  loadOfflinePlaybook,
  OFFLINE_PLAYBOOK_KEY,
  OFFLINE_PLAYBOOK_VERSION,
  saveOfflinePlaybook,
} from './offlineCache';
import { PILOT_CITIES, SEEDED_PROBLEMS } from '@/data/pilotCities';

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };
}

describe('offlineCache', () => {
  it('saves and loads versioned offline playbook snapshot', () => {
    const storage = createMemoryStorage();
    const fixedDate = new Date('2026-12-30T12:00:00.000Z');

    const saved = saveOfflinePlaybook(storage, SEEDED_PROBLEMS, fixedDate);
    expect(saved).not.toBeNull();
    expect(saved?.version).toBe(OFFLINE_PLAYBOOK_VERSION);
    expect(saved?.cachedAt).toBe(fixedDate.toISOString());
    expect(saved?.cityCount).toBe(PILOT_CITIES.length);

    const loaded = loadOfflinePlaybook(storage);
    expect(loaded).toEqual(saved);
    expect(loaded?.problems.length).toBe(SEEDED_PROBLEMS.length);
  });

  it('returns null gracefully on corrupted or outdated cache data', () => {
    const storage = createMemoryStorage();
    storage.setItem(OFFLINE_PLAYBOOK_KEY, '{bad-json');
    expect(loadOfflinePlaybook(storage)).toBeNull();

    storage.setItem(
      OFFLINE_PLAYBOOK_KEY,
      JSON.stringify({ version: 999, cachedAt: '2026-01-01', problems: [] })
    );
    expect(loadOfflinePlaybook(storage)).toBeNull();
  });

  it('handles storage quota errors without throwing', () => {
    const throwingStorage = {
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      getItem: () => {
        throw new Error('SecurityError');
      },
    };

    expect(saveOfflinePlaybook(throwingStorage)).toBeNull();
    expect(loadOfflinePlaybook(throwingStorage)).toBeNull();
  });
});
