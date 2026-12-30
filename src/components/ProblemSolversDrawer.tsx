'use client';

import { useEffect, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import {
  closeHelpSession,
  listOpenTravelerSessions,
  openOrCreateHelpSession,
  type ActiveChatContext,
  type SessionActionError,
} from '@/lib/sessions';
import { VolunteerChatPanel } from '@/components/VolunteerChatPanel';
import type { ActiveSolver, HelpSession } from '@/types/solotravel';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  LogOut,
  MessageSquare,
  ShieldCheck,
  X,
} from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  problemId: string;
  problemTitle: string;
  cityCode: string;
  isTierZero?: boolean;
  emergencyPhone?: string;
  activeChat?: ActiveChatContext | null;
  onActiveChatChange?: (chat: ActiveChatContext | null) => void;
  onSelectSolver?: (solver: ActiveSolver) => void;
}

export function ProblemSolversDrawer({
  isOpen,
  onClose,
  problemId,
  problemTitle,
  cityCode,
  isTierZero = false,
  emergencyPhone,
  activeChat: controlledChat,
  onActiveChatChange,
  onSelectSolver,
}: Props) {
  const supabase = createClient();
  const [solvers, setSolvers] = useState<ActiveSolver[]>([]);
  const [loading, setLoading] = useState(false);
  const [solverFetchUnavailable, setSolverFetchUnavailable] = useState(false);
  const [connectingVolunteerId, setConnectingVolunteerId] = useState<string | null>(null);
  const [sessionError, setSessionError] = useState<SessionActionError | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [openSessions, setOpenSessions] = useState<HelpSession[]>([]);
  const [closingSlotId, setClosingSlotId] = useState<string | null>(null);
  const [internalChat, setInternalChat] = useState<ActiveChatContext | null>(null);
  const [viewingChat, setViewingChat] = useState(false);

  const isControlled = controlledChat !== undefined;
  const activeChat = isControlled ? controlledChat : internalChat;
  const activeChatRef = useRef<ActiveChatContext | null>(activeChat);
  activeChatRef.current = activeChat;

  function setChat(next: ActiveChatContext | null) {
    if (!isControlled) {
      setInternalChat(next);
    }
    onActiveChatChange?.(next);
  }

  useEffect(() => {
    if (!isOpen) return;
    setSessionError(null);
    setStatusNotice(null);
    setOpenSessions([]);

    const currentChat = activeChatRef.current;
    // If reopening for the same active chat problem, jump directly to chat view
    if (currentChat && (!problemId || currentChat.session.problem_id === problemId)) {
      setViewingChat(true);
    } else {
      setViewingChat(false);
    }
  }, [isOpen, problemId]);

  useEffect(() => {
    if (!isOpen || !problemId) return;
    let active = true;

    async function fetchSolvers() {
      if (!supabase) {
        if (active) {
          setSolvers([]);
          setSolverFetchUnavailable(true);
          setLoading(false);
        }
        return;
      }
      setLoading(true);
      setSolverFetchUnavailable(false);
      try {
        const { data, error } = await supabase.rpc('get_active_solvers', {
          p_problem_id: problemId,
          p_city_code: cityCode,
        });
        if (active && !error && data) {
          setSolvers(data as ActiveSolver[]);
        } else if (active) {
          setSolvers([]);
          if (error) setSolverFetchUnavailable(true);
        }
      } catch {
        if (active) {
          setSolvers([]);
          setSolverFetchUnavailable(true);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchSolvers();
    return () => {
      active = false;
    };
  }, [isOpen, problemId, cityCode, supabase]);

  async function handleStartChat(solver: ActiveSolver) {
    if (connectingVolunteerId) return;
    setConnectingVolunteerId(solver.volunteer_id);
    setSessionError(null);
    setStatusNotice(null);

    const result = await openOrCreateHelpSession(supabase, {
      problemId,
      cityCode,
      solver,
    });

    setConnectingVolunteerId(null);

    if (result.error) {
      setSessionError(result.error);

      if (result.error.kind === 'traveler_chat_cap' && supabase) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          const currentOpen = await listOpenTravelerSessions(supabase, user.id);
          setOpenSessions(currentOpen);
        }
      }
      return;
    }

    if (result.data) {
      const nextChat: ActiveChatContext = {
        session: result.data.session,
        currentUserId: result.data.currentUserId,
        volunteerName: solver.display_name,
        problemTitle,
      };
      setChat(nextChat);
      setViewingChat(true);
      setOpenSessions([]);
      onSelectSolver?.(solver);
    }
  }

  async function handleFreeExistingSlot(sessionToClose: HelpSession) {
    if (closingSlotId) return;
    setClosingSlotId(sessionToClose.id);

    const { error } = await closeHelpSession(supabase, sessionToClose.id);
    setClosingSlotId(null);

    if (error) {
      setSessionError({ kind: 'unknown', message: error });
      return;
    }

    setOpenSessions((prev) => prev.filter((s) => s.id !== sessionToClose.id));
    if (activeChat?.session.id === sessionToClose.id) {
      setChat(null);
    }
    setSessionError(null);
    setStatusNotice('Chat slot freed. You can now start a new live chat.');
  }

  function handleSessionClosed(closedSessionId: string) {
    if (activeChat?.session.id === closedSessionId) {
      setChat(null);
    }
    setViewingChat(false);
    setSessionError(null);
    setStatusNotice('Chat ended — your active chat slot is now free.');
  }

  if (!isOpen) return null;

  const showingActiveChat = viewingChat && activeChat !== null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-md flex-col border-l border-zinc-800 bg-zinc-950 p-5 text-zinc-100">
        <div className="flex items-start justify-between gap-4 border-b border-zinc-800 pb-4">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wider text-emerald-400">
              {showingActiveChat ? 'Live Masked Session' : 'Verified Problem Solvers'}
            </p>
            <h3 className="mt-1 text-sm font-semibold text-white">
              {showingActiveChat ? activeChat.problemTitle || problemTitle : problemTitle}
            </h3>
          </div>
          <button
            onClick={onClose}
            aria-label="Close drawer"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-900 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Hard Tier 0 Emergency Interstitial */}
        {isTierZero && emergencyPhone && (
          <div className="mt-4 rounded-xl border border-red-900/70 bg-red-950/50 p-3 text-xs text-red-100">
            <div className="flex items-center gap-2 font-semibold text-red-300">
              <AlertTriangle className="h-4 w-4" />
              Immediate safety issue? Call emergency services first.
            </div>
            <p className="mt-1 text-red-200/90">
              Local emergency number: <strong>{emergencyPhone}</strong>. Volunteers cannot replace police, ambulance, or embassy support.
            </p>
          </div>
        )}

        {showingActiveChat ? (
          <div className="mt-4 flex min-h-0 flex-1 flex-col gap-3">
            {problemId && (
              <button
                type="button"
                onClick={() => setViewingChat(false)}
                className="flex w-fit items-center gap-1.5 text-xs text-zinc-400 hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to online solvers
              </button>
            )}
            <VolunteerChatPanel
              sessionId={activeChat.session.id}
              currentUserId={activeChat.currentUserId}
              volunteerName={activeChat.volunteerName}
              expiresAt={activeChat.session.expires_at}
              onSessionClosed={handleSessionClosed}
              className="min-h-0 flex-1"
            />
          </div>
        ) : (
          <div className="mt-4 flex-1 space-y-3 overflow-y-auto">
            {activeChat && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-800/70 bg-emerald-950/35 px-3 py-2.5 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-emerald-300">
                    Active chat with {activeChat.volunteerName}
                  </p>
                  <p className="truncate text-[11px] text-zinc-400">
                    {activeChat.problemTitle || activeChat.session.city_code}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingChat(true)}
                  className="shrink-0 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-500"
                >
                  Open Chat
                </button>
              </div>
            )}

            {statusNotice && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-xl border border-emerald-800/70 bg-emerald-950/40 p-3 text-xs text-emerald-200"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>{statusNotice}</span>
              </div>
            )}

            {sessionError && (
              <div
                role="alert"
                className="rounded-xl border border-amber-800/70 bg-amber-950/40 p-3.5 text-xs text-amber-100"
              >
                <div className="flex items-center gap-2 font-semibold text-amber-300">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  {sessionError.kind === 'traveler_chat_cap'
                    ? 'Active chat limit reached (2/2)'
                    : 'Unable to open live chat'}
                </div>
                <p className="mt-1.5 text-amber-100/90">{sessionError.message}</p>

                {sessionError.kind === 'traveler_chat_cap' && openSessions.length > 0 && (
                  <div className="mt-3 space-y-2 border-t border-amber-900/60 pt-2.5">
                    <p className="text-[11px] font-medium text-amber-200/80">
                      Your open sessions — close one to free a slot:
                    </p>
                    {openSessions.map((openSess) => (
                      <div
                        key={openSess.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950/80 px-2.5 py-2"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-zinc-200">
                            {openSess.city_code}
                            {openSess.problem_id ? ` · ${openSess.problem_id}` : ''}
                          </p>
                          <p className="text-[10px] text-zinc-400">
                            Session {openSess.id.slice(0, 8)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleFreeExistingSlot(openSess)}
                          disabled={closingSlotId === openSess.id}
                          className="flex shrink-0 items-center gap-1 rounded-md border border-red-800/70 bg-red-950/60 px-2 py-1 text-[11px] font-medium text-red-200 hover:bg-red-900/60 disabled:opacity-50"
                        >
                          <LogOut className="h-3 w-3" />
                          {closingSlotId === openSess.id ? 'Closing...' : 'End & Free Slot'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {loading ? (
              <p className="text-sm text-zinc-500">Finding online verified solvers...</p>
            ) : solvers.length === 0 ? (
              /* Cold-start & offline/500 fallback state */
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 text-sm text-zinc-300">
                <div className="flex items-center gap-2 font-medium text-white">
                  <Clock className="h-4 w-4 text-amber-400" />
                  {solverFetchUnavailable
                    ? 'Live solver directory unavailable'
                    : 'No verified solvers online right now'}
                </div>
                <p className="mt-2 text-xs text-zinc-400">
                  {solverFetchUnavailable
                    ? 'You appear to be offline or the live solver service is temporarily unreachable. Use the cached steps on the problem card or official Tier 0 emergency contacts above.'
                    : 'Use the cached steps on the problem card or official emergency contacts above while volunteers are offline.'}
                </p>
              </div>
            ) : (
              solvers.map((s) => {
                const isConnecting = connectingVolunteerId === s.volunteer_id;
                return (
                  <div
                    key={s.volunteer_id}
                    className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/70 p-3.5"
                  >
                    <div>
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-white">
                        <ShieldCheck className="h-4 w-4 text-emerald-400" />
                        {s.display_name}
                      </div>
                      <p className="mt-1 text-xs text-zinc-400">
                        Solved this {s.solved_count}x • {s.languages.join(', ')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleStartChat(s)}
                      disabled={Boolean(connectingVolunteerId)}
                      className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      {isConnecting ? 'Opening...' : 'Chat'}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
