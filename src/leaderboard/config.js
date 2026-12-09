// Online leaderboard configuration. Keep `enabled: false` until a Supabase
// project and table exist (see README → "Online leaderboard").
// The anon key is public by design; protect the table with Row Level Security.
export const LEADERBOARD_CONFIG = {
  supabase: {
    enabled: false,
    url: '',        // e.g. https://xxxx.supabase.co
    anonKey: '',
    table: 'bioglow_scores',
  },
};
