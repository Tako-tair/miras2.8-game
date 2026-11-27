// Supabase provider (prepared, not active). Uses the PostgREST endpoint directly,
// so no SDK is required. Enable it in config.js once the table exists:
//
//   create table bioglow_scores (
//     id bigint generated always as identity primary key,
//     name text not null check (char_length(name) <= 32),
//     score int not null check (score between 0 and 600),
//     missions jsonb, tokens int, version text,
//     created_at timestamptz default now()
//   );
//   alter table bioglow_scores enable row level security;
//   create policy "read" on bioglow_scores for select using (true);
//   create policy "insert" on bioglow_scores for insert with check (true);
export class SupabaseProvider {
  constructor({ url, anonKey, table }) {
    if (!url || !anonKey) throw new Error('Supabase url/anonKey missing');
    this.base = url.replace(/\/$/, '') + '/rest/v1/' + table;
    this.headers = { apikey: anonKey, Authorization: 'Bearer ' + anonKey, 'Content-Type': 'application/json' };
  }
  async submit(entry) {
    const res = await fetch(this.base, {
      method: 'POST', headers: { ...this.headers, Prefer: 'return=minimal' },
      body: JSON.stringify({ name: entry.name, score: entry.score, missions: entry.missions, tokens: entry.tokens, version: entry.version }),
    });
    if (!res.ok) throw new Error('Supabase insert failed: ' + res.status);
  }
  async top(limit = 10) {
    const res = await fetch(`${this.base}?select=name,score,created_at&order=score.desc,created_at.asc&limit=${limit}`, { headers: this.headers });
    if (!res.ok) throw new Error('Supabase select failed: ' + res.status);
    return res.json();
  }
}
