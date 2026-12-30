'use client';

import { useEffect, useState } from 'react';
import { loadOfflinePlaybook, saveOfflinePlaybook } from '@/lib/offlineCache';
import { SEEDED_PROBLEMS } from '@/data/pilotCities';
import { WifiOff, CheckCircle2 } from 'lucide-react';

export function useOfflineStatus() {
  const [isOffline, setIsOffline] = useState(false);
  const [cachedCount, setCachedCount] = useState<number>(SEEDED_PROBLEMS.length);

  useEffect(() => {
    setIsOffline(!navigator.onLine);

    if (navigator.onLine) {
      const saved = saveOfflinePlaybook(window.localStorage, SEEDED_PROBLEMS);
      if (saved) setCachedCount(saved.problems.length);
    } else {
      const loaded = loadOfflinePlaybook(window.localStorage);
      if (loaded) setCachedCount(loaded.problems.length);
    }

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Ignore registration errors in restricted or unsupported contexts
      });
    }

    const handleOffline = () => setIsOffline(true);
    const handleOnline = () => {
      setIsOffline(false);
      const saved = saveOfflinePlaybook(window.localStorage, SEEDED_PROBLEMS);
      if (saved) setCachedCount(saved.problems.length);
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  return { isOffline, cachedCount };
}

export function OfflineStatusBadge({ isOffline }: { isOffline: boolean }) {
  if (isOffline) {
    return (
      <span
        data-testid="offline-badge"
        className="flex items-center gap-1.5 rounded-full border border-amber-500/50 bg-amber-950/60 px-2.5 py-1 text-[11px] font-medium text-amber-200"
      >
        <WifiOff className="h-3 w-3 text-amber-400" />
        Offline
      </span>
    );
  }

  return (
    <span
      data-testid="offline-ready-badge"
      className="hidden items-center gap-1.5 rounded-full border border-emerald-900/70 bg-emerald-950/40 px-2.5 py-1 text-[11px] font-medium text-emerald-300 sm:flex"
    >
      <CheckCircle2 className="h-3 w-3 text-emerald-400" />
      Offline Ready
    </span>
  );
}

export function OfflineModeBanner({
  isOffline,
  cachedCount,
}: {
  isOffline: boolean;
  cachedCount: number;
}) {
  if (!isOffline) return null;

  return (
    <div
      role="status"
      data-testid="offline-banner"
      className="border-b border-amber-900/60 bg-amber-950/50 px-6 py-2.5 text-xs text-amber-100"
    >
      <div className="mx-auto flex max-w-6xl items-center gap-2">
        <WifiOff className="h-4 w-4 shrink-0 text-amber-400" />
        <p>
          <strong>Zero-signal offline mode:</strong> Tier 0 emergency numbers and{' '}
          {cachedCount} cached city playbooks remain available without internet.
        </p>
      </div>
    </div>
  );
}
