export type TriageTier = 0 | 1 | 2 | 3;

export type ProblemCategory =
  | 'Emergency'
  | 'In-Transit'
  | 'Showers'
  | 'Safety'
  | 'Transport'
  | 'Docs';

export interface ProblemCard {
  id: string;
  cityCode: string;
  title: string;
  category: ProblemCategory;
  tier: TriageTier;
  urgent?: boolean;
  tags: string[];
  steps: string[];
  verifiedAgo: string;
  upvotes: number;
  activeLocals: number;
  actionLabel?: string;
  locationTips?: string[];
}

export interface CityVolunteerPreview {
  id: string;
  cityCode: string;
  name: string;
  neighborhood: string;
  status: 'online' | 'away';
  languages: string[];
  specialty: string;
  initials: string;
  accent: string;
}

export interface EmbassyContact {
  country: string;
  phone: string;
  address: string;
}

export interface VolunteerProfile {
  user_id: string;
  city_code: string;
  display_name: string;
  languages: string[];
  is_verified: boolean;
  max_concurrent_chats: number;
}

export interface HelpSession {
  id: string;
  traveler_id: string;
  volunteer_id: string;
  window_id: string;
  city_code: string;
  problem_id?: string | null;
  status: 'open' | 'closed' | 'reported';
  call_requested: boolean;
  expires_at: string;
  report_reason?: string | null;
  created_at: string;
}

export interface SessionMessage {
  id: string;
  session_id: string;
  sender_id: string;
  body: string;
  created_at: string;
}

export interface ActiveSolver {
  volunteer_id: string;
  display_name: string;
  languages: string[];
  solved_count: number;
  active_chats: number;
  window_id: string;
}
