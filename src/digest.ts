/** What linkdigest.dev answers, as far as a note uses it (https://linkdigest.dev/openapi.json). */

export interface Digest {
  platform?: string;
  title?: string;
  author?: string;
  posted_at?: string;
  source_url?: string;
  duration_seconds?: number | null;
  caption?: string;
  key_points?: string[];
  key_point_support?: { point_index: number; t?: number | null; verified?: boolean }[] | null;
  transcript?: { t: number; text: string }[];
  chapters?: { t: number; title: string; summary?: string }[];
  outline?: { start: number; end: number; title: string; summary?: string[] }[];
  on_screen?: { t: number; text: string }[];
  on_screen_persistent?: string[];
  ocr_text?: string[];
  tags?: string[];
  stats?: { likes?: number | null } | null;
  partial?: Part | null;
  depth?: string;
  /** A creator's page or a collection: its posts, to be read one by one. */
  creator_posts?: { posts?: ListedPost[]; list_page?: string } | null;
  cached?: boolean;
  credits?: number;
  credits_left?: number;
  rest_credits?: number;
  /** An answer without an account holds the summary; the text itself is collected after signing in. */
  trial?: boolean;
  transcript_count?: number;
  full_text?: { what?: string; what_zh?: string; then?: { body?: Ask } } | null;
}

export interface Part {
  read_seconds: number;
  duration_seconds: number;
  next_chapters?: { t: number; title: string }[];
}

export interface ListedPost {
  url: string;
  title: string;
  seconds?: number | null;
  images?: number | null;
  likes?: number | null;
  views?: number | null;
  posted_at?: string | null;
}

/** What is asked of linkdigest.dev: the link, and nothing else from the vault. */
export interface Ask {
  url: string;
  depth?: string;
  partial_ok?: boolean;
  max_credits?: number;
}
