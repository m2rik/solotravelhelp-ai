'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  CITY_VOLUNTEER_PREVIEWS,
  PILOT_CITIES,
  SEEDED_PROBLEMS,
  UPCOMING_COUNTRIES,
} from '@/data/pilotCities';
import { CityThumbnail, CountryFlag } from '@/components/CityVisuals';
import { LiveVolunteersSidebar } from '@/components/LiveVolunteersSidebar';
import {
  OfflineModeBanner,
  OfflineStatusBadge,
  useOfflineStatus,
} from '@/components/OfflinePwaManager';
import { ProblemSolversDrawer } from '@/components/ProblemSolversDrawer';
import type { ActiveChatContext } from '@/lib/sessions';
import type { ProblemCard } from '@/types/solotravel';
import {
  AlertTriangle,
  Bookmark,
  Building2,
  ChevronRight,
  Compass,
  ExternalLink,
  MapPin,
  MessageSquare,
  Phone,
  Search,
  Shield,
  ShieldAlert,
  ShowerHead,
  ThumbsUp,
  User,
  Users,
  X,
} from 'lucide-react';

type FilterChipId =
  | 'all'
  | 'flight-delays'
  | 'showers'
  | 'lost-docs'
  | 'safety'
  | 'transport';

const CATEGORY_CHIPS: { id: FilterChipId; label: string }[] = [
  { id: 'all', label: 'All Problems' },
  { id: 'flight-delays', label: 'Flight Delays' },
  { id: 'showers', label: 'Cheap Showers / Stay' },
  { id: 'lost-docs', label: 'Lost Documents' },
  { id: 'safety', label: 'Safety / Scams' },
  { id: 'transport', label: 'Local Transport' },
];

const SAVED_CARDS_KEY = 'solotravelhelp:saved-cards:v1';

function matchesChip(card: ProblemCard, chip: FilterChipId): boolean {
  switch (chip) {
    case 'all':
      return true;
    case 'flight-delays':
      return card.category === 'In-Transit';
    case 'showers':
      return (
        card.category === 'Showers' ||
        card.tags.some((t) => t.toLowerCase().includes('shower'))
      );
    case 'lost-docs':
      return card.category === 'Docs';
    case 'safety':
      return card.category === 'Safety' || card.category === 'Emergency';
    case 'transport':
      return card.category === 'Transport';
  }
}

export default function HomePage() {
  const [selectedCity, setSelectedCity] = useState<string>('TYO');
  const [query, setQuery] = useState('');
  const [activeChip, setActiveChip] = useState<FilterChipId>('all');
  const [activeProblem, setActiveProblem] = useState<ProblemCard | null>(null);
  const [activeChat, setActiveChat] = useState<ActiveChatContext | null>(null);
  const [resumeChatOpen, setResumeChatOpen] = useState(false);
  const [expandedTipsId, setExpandedTipsId] = useState<string | null>(null);
  const [upvotedIds, setUpvotedIds] = useState<Record<string, boolean>>({});
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [showEmbassyModal, setShowEmbassyModal] = useState(false);
  const [showVolunteerModal, setShowVolunteerModal] = useState(false);
  const { isOffline, cachedCount } = useOfflineStatus();

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SAVED_CARDS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, boolean>;
        setSavedIds(parsed);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const cityMeta = useMemo(
    () => PILOT_CITIES.find((c) => c.code === selectedCity) ?? PILOT_CITIES[0],
    [selectedCity]
  );

  const cityVolunteers = useMemo(
    () => CITY_VOLUNTEER_PREVIEWS.filter((v) => v.cityCode === selectedCity),
    [selectedCity]
  );

  const filteredProblems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SEEDED_PROBLEMS.filter((p) => {
      if (p.cityCode !== selectedCity) return false;
      if (!matchesChip(p, activeChip)) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q)) ||
        p.steps.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [selectedCity, query, activeChip]);

  function handleSelectCity(code: string) {
    setSelectedCity(code);
    setActiveChip('all');
    setExpandedTipsId(null);
  }

  function handleToggleUpvote(cardId: string) {
    setUpvotedIds((prev) => ({ ...prev, [cardId]: !prev[cardId] }));
  }

  function handleToggleSave(cardId: string) {
    setSavedIds((prev) => {
      const next = { ...prev, [cardId]: !prev[cardId] };
      try {
        window.localStorage.setItem(SAVED_CARDS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }

  function handleSidebarQuickChat() {
    const targetProblem =
      filteredProblems[0] ??
      SEEDED_PROBLEMS.find((p) => p.cityCode === selectedCity) ??
      SEEDED_PROBLEMS[0];
    setActiveProblem(targetProblem);
  }

  return (
    <main className="min-h-screen bg-black text-zinc-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-zinc-900 bg-zinc-950/95 px-4 py-3 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Compass className="h-5 w-5 text-lime-400" />
            <span className="text-base font-bold tracking-tight text-white sm:text-lg">
              solotravelhelp.ai
            </span>
            <span className="rounded bg-lime-400 px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide text-black">
              BETA
            </span>
          </div>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-6 text-xs font-medium text-zinc-400 lg:flex"
          >
            <a href="#problems-repo" className="transition hover:text-white">
              Explore Problems
            </a>
            <a href="#live-volunteers" className="transition hover:text-white">
              Local Volunteers
            </a>
            <a href="#emergency-bar" className="transition hover:text-white">
              AI Triage SOS
            </a>
            <button
              type="button"
              onClick={() => setShowVolunteerModal(true)}
              className="transition hover:text-white"
            >
              About
            </button>
          </nav>

          <div className="flex items-center gap-2.5">
            <OfflineStatusBadge isOffline={isOffline} />
            {!isOffline && (
              <span className="hidden items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-950/50 px-3 py-1 text-xs font-medium text-emerald-300 md:flex">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Live Status: 1,420 Online
              </span>
            )}
            <a
              href="#emergency-bar"
              className="flex items-center gap-1.5 rounded-xl bg-red-500 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm shadow-red-950/60 transition hover:bg-red-400"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Emergency SOS
            </a>
            <button
              type="button"
              onClick={() => setShowVolunteerModal(true)}
              aria-label="Account & safety guardrails"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-zinc-300 transition hover:border-zinc-500 hover:text-white"
            >
              <User className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <OfflineModeBanner isOffline={isOffline} cachedCount={cachedCount} />

      {/* Two-Tier Country & City Selector Strip */}
      <section className="border-b border-zinc-900 bg-zinc-950/65 px-4 py-4 sm:px-6">
        <div className="mx-auto max-w-7xl space-y-3">
          {/* Row 1: Countries */}
          <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
            {PILOT_CITIES.map((item) => {
              const active = item.code === selectedCity;
              return (
                <button
                  key={`country-${item.countryCode}`}
                  type="button"
                  onClick={() => handleSelectCity(item.code)}
                  className={`flex shrink-0 items-center gap-2.5 rounded-xl border px-3.5 py-2 text-left transition ${
                    active
                      ? 'border-lime-400 bg-lime-400/10 shadow-[0_0_16px_rgba(163,230,53,0.16)]'
                      : 'border-zinc-800 bg-zinc-950 hover:border-zinc-700'
                  }`}
                >
                  <CountryFlag code={item.countryCode} />
                  <div>
                    <p
                      className={`text-xs font-semibold leading-tight ${
                        active ? 'text-white' : 'text-zinc-200'
                      }`}
                    >
                      {item.country}
                    </p>
                    {active && (
                      <p className="text-[10px] font-medium text-lime-300">Selected</p>
                    )}
                  </div>
                </button>
              );
            })}

            {UPCOMING_COUNTRIES.map((item) => (
              <div
                key={`upcoming-${item.countryCode}`}
                title="Expanding after 5-city pilot"
                className="flex shrink-0 items-center gap-2.5 rounded-xl border border-zinc-900 bg-zinc-950/60 px-3.5 py-2 opacity-60"
              >
                <CountryFlag code={item.countryCode} />
                <div>
                  <p className="text-xs font-medium leading-tight text-zinc-400">
                    {item.country}
                  </p>
                  <p className="text-[10px] text-zinc-600">Soon</p>
                </div>
              </div>
            ))}

            <span
              aria-hidden="true"
              className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full border border-zinc-800 bg-zinc-950 text-zinc-500 sm:flex"
            >
              <ChevronRight className="h-4 w-4" />
            </span>
          </div>

          {/* Row 2: Pilot Cities with Scenic Thumbnails */}
          <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
            {PILOT_CITIES.map((item) => {
              const active = item.code === selectedCity;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => handleSelectCity(item.code)}
                  className={`relative flex shrink-0 items-center gap-3 rounded-xl border px-2.5 py-2 text-left transition ${
                    active
                      ? 'border-lime-400 bg-lime-400/10 shadow-[0_0_16px_rgba(163,230,53,0.14)]'
                      : 'border-zinc-800 bg-zinc-950 hover:border-zinc-700'
                  }`}
                >
                  <CityThumbnail cityCode={item.code} />
                  <div className="pr-1">
                    <p
                      className={`text-xs font-semibold leading-tight ${
                        active ? 'text-white' : 'text-zinc-200'
                      }`}
                    >
                      {item.city}
                    </p>
                    <p
                      className={`mt-0.5 text-[10px] ${
                        active ? 'text-lime-300' : 'text-zinc-500'
                      }`}
                    >
                      {active
                        ? `Selected — ${item.onlineLocals} online locals`
                        : `${item.onlineLocals} online locals`}
                    </p>
                  </div>
                  {active && (
                    <span className="absolute -bottom-[2px] left-1/2 h-1 w-10 -translate-x-1/2 rounded-full bg-lime-400" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Content Container */}
      <section className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {/* Search Input + Integrated Filter Chips */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950/90 p-3 shadow-inner">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-zinc-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search verified solutions in ${cityMeta.city}...`}
              className="w-full rounded-xl bg-transparent py-2.5 pl-10 pr-4 text-sm text-white placeholder-zinc-500 outline-none"
            />
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-zinc-900 pt-2.5">
            {CATEGORY_CHIPS.map((chip) => {
              const selected = activeChip === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setActiveChip(chip.id)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    selected
                      ? 'border-zinc-500 bg-zinc-800 text-white'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Centered 5-Pill Tier 0 Emergency & Quick Utility Bar */}
        <div
          id="emergency-bar"
          className="flex flex-wrap items-center justify-center gap-2.5 text-xs"
        >
          <span className="flex items-center gap-1.5 rounded-full border border-red-500/50 bg-red-950/60 px-4 py-2 font-semibold text-red-100 shadow-[0_0_14px_rgba(239,68,68,0.16)]">
            <Phone className="h-3.5 w-3.5 text-red-400" />
            Ambulance: {cityMeta.emergency.ambulance}
          </span>
          <span className="flex items-center gap-1.5 rounded-full border border-blue-500/50 bg-blue-950/60 px-4 py-2 font-semibold text-blue-100 shadow-[0_0_14px_rgba(59,130,246,0.16)]">
            <Shield className="h-3.5 w-3.5 text-blue-400" />
            Police: {cityMeta.emergency.police}
          </span>
          <span className="flex items-center gap-1.5 rounded-full border border-amber-500/50 bg-amber-950/60 px-4 py-2 font-semibold text-amber-100 shadow-[0_0_14px_rgba(245,158,11,0.15)]">
            <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
            Tourist Helpline: {cityMeta.emergency.helpline}
          </span>
          <button
            type="button"
            onClick={() =>
              setActiveChip((prev) => (prev === 'showers' ? 'all' : 'showers'))
            }
            className={`flex items-center gap-1.5 rounded-full border px-4 py-2 font-semibold transition ${
              activeChip === 'showers'
                ? 'border-purple-400 bg-purple-900/70 text-white'
                : 'border-purple-500/50 bg-purple-950/60 text-purple-100 hover:bg-purple-900/50'
            }`}
          >
            <ShowerHead className="h-3.5 w-3.5 text-purple-300" />
            Day Showers &amp; Rest
          </button>
          <button
            type="button"
            onClick={() => setShowEmbassyModal(true)}
            className="flex items-center gap-1.5 rounded-full border border-emerald-500/50 bg-emerald-950/60 px-4 py-2 font-semibold text-emerald-100 transition hover:bg-emerald-900/50"
          >
            <Building2 className="h-3.5 w-3.5 text-emerald-400" />
            Embassy / Consul Directory
          </button>
        </div>

        {/* Two-Column Hub: Verified Problem Repository (Left) + Live Volunteers (Right) */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div id="problems-repo" className="space-y-4 lg:col-span-8">
            <h2 className="text-base font-semibold text-white">
              Verified Problem &amp; Solution Repository for {cityMeta.city}
            </h2>

            {filteredProblems.length === 0 ? (
              <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 text-sm text-zinc-400">
                No verified cards match your current filter in {cityMeta.city}.
                {activeChip !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setActiveChip('all')}
                    className="ml-2 text-emerald-400 underline hover:text-emerald-300"
                  >
                    Reset filter
                  </button>
                )}
              </div>
            ) : (
              filteredProblems.map((card) => {
                const isUpvoted = Boolean(upvotedIds[card.id]);
                const isSaved = Boolean(savedIds[card.id]);
                const tipsOpen = expandedTipsId === card.id;
                const displayUpvotes = card.upvotes + (isUpvoted ? 1 : 0);

                return (
                  <article
                    key={card.id}
                    className="rounded-2xl border border-zinc-800/90 bg-zinc-950 p-5 transition hover:border-zinc-700"
                  >
                    {card.urgent && (
                      <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-red-400">
                        URGENT / POPULAR
                      </p>
                    )}

                    <h3 className="flex items-start gap-2 text-sm font-semibold leading-snug text-white sm:text-base">
                      {card.tier === 0 ? (
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                      ) : card.urgent ? (
                        <span
                          aria-hidden="true"
                          className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]"
                        />
                      ) : (
                        <ShowerHead className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                      )}
                      <span>{card.title}</span>
                    </h3>

                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                      {card.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-zinc-300"
                        >
                          {tag}
                        </span>
                      ))}
                      <span className="ml-1 text-zinc-500">
                        Verified {card.verifiedAgo}
                      </span>
                    </div>

                    <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-zinc-300 sm:text-sm">
                      {card.steps.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ol>

                    {tipsOpen && card.locationTips && card.locationTips.length > 0 && (
                      <div className="mt-3 rounded-xl border border-zinc-800 bg-zinc-900/70 p-3 text-xs text-zinc-300">
                        <p className="mb-1.5 flex items-center gap-1.5 font-semibold text-emerald-300">
                          <MapPin className="h-3.5 w-3.5" />
                          Offline Location &amp; Access Notes
                        </p>
                        <ul className="list-disc space-y-1 pl-4 text-zinc-400">
                          {card.locationTips.map((tip, idx) => (
                            <li key={idx}>{tip}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-zinc-900 pt-3 text-xs">
                      {card.locationTips && card.locationTips.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedTipsId((prev) =>
                              prev === card.id ? null : card.id
                            )
                          }
                          className="flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white"
                        >
                          <ExternalLink className="h-3.5 w-3.5 text-zinc-400" />
                          {card.actionLabel ?? 'View Map & Booking Links'}
                        </button>
                      )}

                      <button
                        type="button"
                        aria-label="Live Help for This Problem"
                        onClick={() => setActiveProblem(card)}
                        className="flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 font-medium text-emerald-300 transition hover:bg-emerald-500/20"
                      >
                        <Users className="h-3.5 w-3.5" />
                        Ask a Local ({card.activeLocals} Active)
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleUpvote(card.id)}
                        className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-medium transition ${
                          isUpvoted
                            ? 'border-emerald-500/50 bg-emerald-950/50 text-emerald-300'
                            : 'border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:border-zinc-700 hover:text-white'
                        }`}
                      >
                        <ThumbsUp className="h-3.5 w-3.5" />
                        {displayUpvotes} Upvotes
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleSave(card.id)}
                        className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-medium transition ${
                          isSaved
                            ? 'border-lime-500/50 bg-lime-950/40 text-lime-300'
                            : 'border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:border-zinc-700 hover:text-white'
                        }`}
                      >
                        <Bookmark className="h-3.5 w-3.5" />
                        {isSaved ? 'Saved' : 'Save'}
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>

          {/* Right Column: Live City Volunteers Sidebar */}
          <div className="lg:col-span-4">
            <LiveVolunteersSidebar
              cityName={cityMeta.city}
              volunteers={cityVolunteers}
              onStartQuickChat={handleSidebarQuickChat}
              onBecomeVolunteer={() => setShowVolunteerModal(true)}
            />
          </div>
        </div>
      </section>

      {/* Floating Resume Chat Pill when drawer is minimized */}
      {activeChat && !activeProblem && !resumeChatOpen && (
        <button
          type="button"
          onClick={() => setResumeChatOpen(true)}
          className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full border border-emerald-500/50 bg-zinc-950/95 px-4 py-2.5 text-xs font-semibold text-emerald-300 shadow-lg shadow-emerald-950/40 backdrop-blur hover:bg-zinc-900"
        >
          <MessageSquare className="h-4 w-4 text-emerald-400" />
          <span>Resume chat with {activeChat.volunteerName}</span>
        </button>
      )}

      {/* Offline Embassy / Consul Directory Modal */}
      {showEmbassyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-950 p-5 text-zinc-100">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-emerald-400" />
                <h3 className="text-sm font-semibold">
                  {cityMeta.city} Embassy &amp; Consular Directory (Offline)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowEmbassyModal(false)}
                aria-label="Close embassy directory"
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-900 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-2.5">
              {cityMeta.embassies.map((emb) => (
                <div
                  key={emb.country}
                  className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 text-xs"
                >
                  <p className="font-semibold text-white">{emb.country}</p>
                  <p className="mt-1 font-medium text-emerald-300">{emb.phone}</p>
                  <p className="mt-0.5 text-zinc-400">{emb.address}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Volunteer Guardrails & Onboarding Info Modal */}
      {showVolunteerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-950 p-5 text-zinc-100">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-emerald-400" />
                <h3 className="text-sm font-semibold">
                  Two-Sided Volunteer Safety Guardrails
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowVolunteerModal(false)}
                aria-label="Close volunteer info"
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-900 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ul className="mt-4 space-y-2 text-xs leading-relaxed text-zinc-300">
              <li>• Verified local profile required before accepting live chats.</li>
              <li>• Volunteers choose scheduled availability windows and claim specific problem cards.</li>
              <li>• Personal phone numbers and emails stay masked inside encrypted Supabase RLS chat sessions.</li>
              <li>• Travelers are capped at 2 active chats (4h auto-expiry) and 1 session per availability window.</li>
            </ul>
          </div>
        </div>
      )}

      {/* Verified Problem Solvers Slide-Over Drawer */}
      <ProblemSolversDrawer
        isOpen={Boolean(activeProblem) || (resumeChatOpen && Boolean(activeChat))}
        onClose={() => {
          setActiveProblem(null);
          setResumeChatOpen(false);
        }}
        problemId={activeProblem?.id ?? activeChat?.session.problem_id ?? ''}
        problemTitle={activeProblem?.title ?? activeChat?.problemTitle ?? ''}
        cityCode={activeProblem?.cityCode ?? activeChat?.session.city_code ?? cityMeta.code}
        isTierZero={activeProblem?.tier === 0}
        emergencyPhone={cityMeta.emergency.police}
        activeChat={activeChat}
        onActiveChatChange={(next) => {
          setActiveChat(next);
          if (!next) {
            setResumeChatOpen(false);
          }
        }}
      />
    </main>
  );
}
