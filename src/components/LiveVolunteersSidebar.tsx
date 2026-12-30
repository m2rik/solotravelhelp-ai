'use client';

import type { CityVolunteerPreview } from '@/types/solotravel';
import { MessageSquare, UserPlus } from 'lucide-react';

interface Props {
  cityName: string;
  volunteers: CityVolunteerPreview[];
  onStartQuickChat: () => void;
  onBecomeVolunteer: () => void;
}

export function LiveVolunteersSidebar({
  cityName,
  volunteers,
  onStartQuickChat,
  onBecomeVolunteer,
}: Props) {
  const onlineCount = volunteers.filter((v) => v.status === 'online').length;

  return (
    <aside id="live-volunteers" className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-white">
          Live {cityName} Volunteers{' '}
          <span className="text-sm font-medium text-lime-400">
            ({onlineCount} Online Now)
          </span>
        </h2>
        <button
          type="button"
          onClick={onBecomeVolunteer}
          className="flex shrink-0 items-center gap-1.5 rounded-lg border border-emerald-500/45 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25"
        >
          <UserPlus className="h-3.5 w-3.5" />
          Become a Volunteer
        </button>
      </div>

      <button
        type="button"
        onClick={onStartQuickChat}
        className="flex w-full items-center gap-2.5 rounded-xl border border-emerald-500/35 bg-emerald-950/35 px-4 py-2.5 text-left text-xs font-medium text-emerald-200 transition hover:border-emerald-400/60 hover:bg-emerald-950/55"
      >
        <MessageSquare className="h-4 w-4 shrink-0 text-emerald-400" />
        <span>Message a verified local for instant help</span>
      </button>

      <div className="space-y-3">
        {volunteers.map((vol) => {
          const isOnline = vol.status === 'online';
          return (
            <div
              key={vol.id}
              className="rounded-2xl border border-zinc-800/90 bg-zinc-950 p-4 transition hover:border-zinc-700"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-zinc-700 bg-gradient-to-br ${vol.accent} text-xs font-bold text-white`}
                  >
                    {vol.initials}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">
                      {vol.name}{' '}
                      <span className="font-normal text-zinc-400">
                        ({vol.neighborhood})
                      </span>
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-zinc-400">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          isOnline ? 'bg-emerald-400' : 'bg-amber-400'
                        }`}
                      />
                      <span className={isOnline ? 'text-emerald-300' : 'text-amber-300'}>
                        {isOnline ? 'Online' : 'Away'}
                      </span>
                      <span>• Speaks {vol.languages.join('/')}</span>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onStartQuickChat}
                  disabled={!isOnline}
                  className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                    isOnline
                      ? 'border-zinc-700 bg-zinc-900 text-zinc-100 hover:border-emerald-500/60 hover:bg-emerald-950/50 hover:text-emerald-200'
                      : 'cursor-not-allowed border-zinc-800/70 bg-zinc-950 text-zinc-500'
                  }`}
                >
                  <MessageSquare className="h-3 w-3" />
                  Chat Now
                </button>
              </div>

              <p className="mt-2.5 pl-[52px] text-xs leading-relaxed text-zinc-400">
                &ldquo;{vol.specialty}&rdquo;
              </p>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
