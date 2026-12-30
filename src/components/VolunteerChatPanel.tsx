'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { closeHelpSession } from '@/lib/sessions';
import type { SessionMessage } from '@/types/solotravel';
import { Send, ShieldCheck, PhoneOff, LogOut, Clock } from 'lucide-react';

interface Props {
  sessionId: string;
  currentUserId: string;
  volunteerName: string;
  expiresAt?: string;
  onSessionClosed?: (sessionId: string) => void;
  className?: string;
}

function formatExpiryLabel(expiresAt?: string): string {
  if (!expiresAt) return 'Auto-expires after 4h';
  const diffMs = new Date(expiresAt).getTime() - Date.now();
  if (Number.isNaN(diffMs) || diffMs <= 0) return 'Session expired';
  const mins = Math.ceil(diffMs / 60000);
  if (mins < 60) return `Expires in ${mins}m`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `Expires in ${hrs}h ${remMins}m` : `Expires in ${hrs}h`;
}

export function VolunteerChatPanel({
  sessionId,
  currentUserId,
  volunteerName,
  expiresAt,
  onSessionClosed,
  className = 'h-[460px]',
}: Props) {
  const supabase = createClient();
  const [messages, setMessages] = useState<SessionMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    let active = true;

    async function loadMessages() {
      const { data, error: loadErr } = await client
        .from('session_messages')
        .select('*')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: true });

      if (active && !loadErr && data) {
        setMessages(data as SessionMessage[]);
      }
    }

    loadMessages();

    const channel = client
      .channel(`session:${sessionId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'session_messages',
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => {
          const nextMsg = payload.new as SessionMessage;
          setMessages((prev) =>
            prev.some((m) => m.id === nextMsg.id) ? prev : [...prev, nextMsg]
          );
        }
      )
      .subscribe();

    return () => {
      active = false;
      client.removeChannel(channel);
    };
  }, [sessionId, supabase]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || sending || closing) return;
    if (!supabase) {
      setError('Live chat requires a Supabase connection.');
      return;
    }

    setSending(true);
    setError(null);

    const { data: inserted, error: insertErr } = await supabase
      .from('session_messages')
      .insert({
        session_id: sessionId,
        sender_id: currentUserId,
        body: trimmed,
      })
      .select('*')
      .single();

    setSending(false);

    if (insertErr) {
      setError(insertErr.message);
      return;
    }

    if (inserted) {
      const nextMsg = inserted as SessionMessage;
      setMessages((prev) =>
        prev.some((m) => m.id === nextMsg.id) ? prev : [...prev, nextMsg]
      );
    }

    setDraft('');
  }

  async function handleCloseSession() {
    if (closing) return;
    setClosing(true);
    setError(null);

    const { error: closeErr } = await closeHelpSession(supabase, sessionId);
    setClosing(false);

    if (closeErr) {
      setError(closeErr);
      return;
    }

    onSessionClosed?.(sessionId);
  }

  return (
    <div
      className={`flex flex-col rounded-2xl border border-zinc-800 bg-zinc-950 text-zinc-100 ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 px-4 py-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <span className="text-sm font-semibold">{volunteerName}</span>
          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] text-emerald-300">
            Masked Chat
          </span>
        </div>
        <button
          type="button"
          onClick={handleCloseSession}
          disabled={closing}
          aria-label="End chat and free slot"
          className="flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs font-medium text-zinc-200 transition hover:border-red-500/50 hover:bg-red-950/50 hover:text-red-200 disabled:opacity-50"
        >
          <LogOut className="h-3.5 w-3.5" />
          {closing ? 'Ending...' : 'End Chat · Free Slot'}
        </button>
      </div>

      <div className="flex items-center justify-between border-b border-zinc-900 bg-zinc-950/80 px-4 py-1.5 text-[11px] text-zinc-400">
        <span className="flex items-center gap-1">
          <Clock className="h-3 w-3 text-zinc-500" />
          {formatExpiryLabel(expiresAt)}
        </span>
        <span className="flex items-center gap-1">
          <PhoneOff className="h-3 w-3 text-zinc-500" />
          Voice calls unlock in Phase 2
        </span>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.length === 0 && (
          <p className="text-center text-xs text-zinc-500">
            Personal phone numbers stay hidden. Share your neighborhood and what you need help with.
          </p>
        )}
        {messages.map((msg) => {
          const isMe = msg.sender_id === currentUserId;
          return (
            <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-sm ${
                  isMe ? 'bg-emerald-600 text-white' : 'bg-zinc-800 text-zinc-100'
                }`}
              >
                {msg.body}
              </div>
            </div>
          );
        })}
      </div>

      {error && (
        <div
          role="alert"
          className="border-t border-red-900/60 bg-red-950/60 px-4 py-2 text-xs text-red-200"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-zinc-800 p-3">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Message volunteer securely..."
          maxLength={2000}
          disabled={closing}
          className="flex-1 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white placeholder-zinc-500 outline-none focus:border-emerald-500 disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={sending || closing || !draft.trim()}
          aria-label="Send message"
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white transition hover:bg-emerald-500 disabled:opacity-40"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
