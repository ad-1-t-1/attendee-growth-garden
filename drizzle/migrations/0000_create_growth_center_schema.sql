-- 1. campaigns
CREATE TABLE public.campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  channel TEXT NOT NULL DEFAULT 'Other',
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.campaigns TO anon, authenticated;
GRANT ALL ON public.campaigns TO service_role;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public full access to campaigns" ON public.campaigns FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- 2. campaign_funnel
CREATE TABLE public.campaign_funnel (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_name TEXT NOT NULL UNIQUE REFERENCES public.campaigns(name) ON UPDATE CASCADE ON DELETE CASCADE,
  identified INTEGER NOT NULL DEFAULT 0 CHECK (identified >= 0),
  registered INTEGER NOT NULL DEFAULT 0 CHECK (registered >= 0),
  confirmed INTEGER NOT NULL DEFAULT 0 CHECK (confirmed >= 0),
  attended INTEGER NOT NULL DEFAULT 0 CHECK (attended >= 0),
  spend_inr NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (spend_inr >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.campaign_funnel TO anon, authenticated;
GRANT ALL ON public.campaign_funnel TO service_role;
ALTER TABLE public.campaign_funnel ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public full access to campaign_funnel" ON public.campaign_funnel FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- 3. daily_metrics
CREATE TABLE public.daily_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_name TEXT NOT NULL REFERENCES public.campaigns(name) ON UPDATE CASCADE ON DELETE CASCADE,
  date DATE NOT NULL,
  spend_inr NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (spend_inr >= 0),
  registration_starts INTEGER NOT NULL DEFAULT 0 CHECK (registration_starts >= 0),
  UNIQUE (campaign_name, date)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.daily_metrics TO anon, authenticated;
GRANT ALL ON public.daily_metrics TO service_role;
ALTER TABLE public.daily_metrics ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public full access to daily_metrics" ON public.daily_metrics FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- 4. targets
CREATE TABLE public.targets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version TEXT NOT NULL UNIQUE,
  identified INTEGER NOT NULL CHECK (identified >= 0),
  registrations INTEGER NOT NULL CHECK (registrations >= 0),
  visitors INTEGER NOT NULL CHECK (visitors >= 0),
  budget_inr NUMERIC(12, 2) NOT NULL CHECK (budget_inr >= 0)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.targets TO anon, authenticated;
GRANT ALL ON public.targets TO service_role;
ALTER TABLE public.targets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public full access to targets" ON public.targets FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- 5. tasks
CREATE TABLE public.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  campaign TEXT NOT NULL DEFAULT '',
  owner TEXT NOT NULL DEFAULT '',
  due_date DATE,
  status TEXT NOT NULL DEFAULT 'todo',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tasks TO anon, authenticated;
GRANT ALL ON public.tasks TO service_role;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public full access to tasks" ON public.tasks FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- 6. assumptions
CREATE TABLE public.assumptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  low NUMERIC(12, 2) NOT NULL DEFAULT 0,
  base NUMERIC(12, 2) NOT NULL DEFAULT 0,
  high NUMERIC(12, 2) NOT NULL DEFAULT 0,
  type TEXT NOT NULL DEFAULT 'projection'
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.assumptions TO anon, authenticated;
GRANT ALL ON public.assumptions TO service_role;
ALTER TABLE public.assumptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public full access to assumptions" ON public.assumptions FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- Seed campaigns
INSERT INTO public.campaigns (name, channel, status) VALUES
  ('Campus Ambassadors', 'Peer Referral', 'active'),
  ('WhatsApp Club Broadcasts', 'Community', 'active'),
  ('Instagram Reels Ads', 'Paid Social', 'active'),
  ('Tech Club Workshops', 'On-Campus', 'active'),
  ('Email Newsletter Blast', 'Email', 'active'),
  ('Outdoor Campus Hoardings', 'Offline', 'paused');

-- Seed campaign_funnel
INSERT INTO public.campaign_funnel (campaign_name, identified, registered, confirmed, attended, spend_inr) VALUES
  ('Campus Ambassadors', 980, 840, 620, 540, 42000),
  ('WhatsApp Club Broadcasts', 760, 640, 480, 412, 28000),
  ('Instagram Reels Ads', 920, 610, 410, 316, 68000),
  ('Tech Club Workshops', 280, 215, 145, 118, 15000),
  ('Email Newsletter Blast', 540, 380, 250, 158, 22000),
  ('Outdoor Campus Hoardings', 390, 260, 210, 156, 64000);

-- Seed daily_metrics (10 days across campaigns)
INSERT INTO public.daily_metrics (campaign_name, date, spend_inr, registration_starts) VALUES
  ('Campus Ambassadors', '2025-10-01', 3500, 68),
  ('Campus Ambassadors', '2025-10-02', 4100, 82),
  ('Campus Ambassadors', '2025-10-03', 4400, 94),
  ('Campus Ambassadors', '2025-10-04', 4800, 108),
  ('Campus Ambassadors', '2025-10-05', 4200, 96),
  ('Campus Ambassadors', '2025-10-06', 4500, 102),
  ('Campus Ambassadors', '2025-10-07', 5200, 121),
  ('Campus Ambassadors', '2025-10-08', 5600, 134),
  ('Campus Ambassadors', '2025-10-09', 5700, 128),

  ('WhatsApp Club Broadcasts', '2025-10-01', 2600, 52),
  ('WhatsApp Club Broadcasts', '2025-10-02', 3000, 65),
  ('WhatsApp Club Broadcasts', '2025-10-03', 3100, 72),
  ('WhatsApp Club Broadcasts', '2025-10-04', 3200, 78),
  ('WhatsApp Club Broadcasts', '2025-10-05', 2900, 70),
  ('WhatsApp Club Broadcasts', '2025-10-06', 3300, 81),
  ('WhatsApp Club Broadcasts', '2025-10-07', 3500, 88),
  ('WhatsApp Club Broadcasts', '2025-10-08', 3200, 84),
  ('WhatsApp Club Broadcasts', '2025-10-09', 3200, 86),

  ('Instagram Reels Ads', '2025-10-01', 7200, 58),
  ('Instagram Reels Ads', '2025-10-02', 7800, 64),
  ('Instagram Reels Ads', '2025-10-03', 8100, 71),
  ('Instagram Reels Ads', '2025-10-04', 7600, 69),
  ('Instagram Reels Ads', '2025-10-05', 7400, 66),
  ('Instagram Reels Ads', '2025-10-06', 7900, 74),
  ('Instagram Reels Ads', '2025-10-07', 8200, 79),
  ('Instagram Reels Ads', '2025-10-08', 7000, 67),
  ('Instagram Reels Ads', '2025-10-09', 6800, 62),

  ('Tech Club Workshops', '2025-10-02', 2500, 28),
  ('Tech Club Workshops', '2025-10-04', 3000, 36),
  ('Tech Club Workshops', '2025-10-06', 3200, 42),
  ('Tech Club Workshops', '2025-10-08', 3300, 48),
  ('Tech Club Workshops', '2025-10-09', 3000, 41),

  ('Email Newsletter Blast', '2025-10-01', 4200, 76),
  ('Email Newsletter Blast', '2025-10-03', 4400, 82),
  ('Email Newsletter Blast', '2025-10-05', 4600, 79),
  ('Email Newsletter Blast', '2025-10-07', 4500, 74),
  ('Email Newsletter Blast', '2025-10-09', 4300, 69),

  ('Outdoor Campus Hoardings', '2025-10-01', 12800, 48),
  ('Outdoor Campus Hoardings', '2025-10-03', 12800, 54),
  ('Outdoor Campus Hoardings', '2025-10-05', 12800, 52),
  ('Outdoor Campus Hoardings', '2025-10-07', 12800, 56),
  ('Outdoor Campus Hoardings', '2025-10-09', 12800, 50);

-- Seed targets
INSERT INTO public.targets (version, identified, registrations, visitors, budget_inr) VALUES
  ('revised', 3600, 3200, 2200, 300000),
  ('launch', 4500, 3800, 2600, 350000);

-- Seed tasks
INSERT INTO public.tasks (title, campaign, owner, due_date, status) VALUES
  ('Double ambassador referral stipends for North Campus hostels', 'Campus Ambassadors', 'Ananya', '2025-10-14', 'in_progress'),
  ('Add WhatsApp 24-hour confirmation reminder flow', 'WhatsApp Club Broadcasts', 'Rohan', '2025-10-13', 'todo'),
  ('Rewrite email subject lines and add calendar invite attachment', 'Email Newsletter Blast', 'Meera', '2025-10-12', 'in_progress'),
  ('Pause South Gate hoarding renewal and reallocate Rs 35k', 'Outdoor Campus Hoardings', 'Vikram', '2025-10-11', 'done'),
  ('Run second robotics workshop to reach 200+ confirmed sample', 'Tech Club Workshops', 'Kabir', '2025-10-16', 'todo');

-- Seed assumptions
INSERT INTO public.assumptions (key, label, low, base, high, type) VALUES
  ('projected_visitors', 'Projected final visitors', 1950, 2240, 2520, 'projection'),
  ('scale_max_cpa', 'SCALE max CPA (INR)', 80, 100, 120, 'threshold'),
  ('scale_min_show_lb', 'SCALE min show-rate 95% LB (%)', 75, 80, 85, 'threshold'),
  ('change_max_show', 'CHANGE max show rate (%)', 65, 70, 75, 'threshold'),
  ('stop_min_cpa', 'STOP min CPA (INR)', 250, 300, 350, 'threshold'),
  ('small_sample_n', 'Small sample cutoff (confirmed)', 150, 200, 250, 'threshold');
