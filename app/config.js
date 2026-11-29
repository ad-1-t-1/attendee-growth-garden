// Public settings only. The Supabase anon/publishable key is designed to be public (access is limited by Row Level Security).
// NEVER put the service_role key or the Gemini key in this file. The Gemini key lives only in Supabase Edge Function secrets.
window.CONFIG = {
  SUPABASE_URL: "",       // e.g. https://abcdxyz.supabase.co
  SUPABASE_KEY: "",       // anon (eyJ...) or publishable (sb_publishable_...) key
};
