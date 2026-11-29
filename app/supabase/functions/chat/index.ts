// @ts-nocheck
// Supabase Edge Function "chat": Growth Analyst for CampusFest.
// Gemini function calling. ALL math happens in the tool functions below, never in the model.
// Secrets: GEMINI_API_KEY (add in Supabase > Edge Functions > Secrets). Optional: GEMINI_MODEL.
// SUPABASE_URL and SUPABASE_ANON_KEY are provided automatically by Supabase.

const env = (k) => (globalThis.Deno ? Deno.env.get(k) : process.env[k]);
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SYSTEM = `You are the Growth Analyst for CampusFest 2025 (attendee growth).
RULES:
1. Answer ONLY from tool results. Always call a tool before stating any number. Never do arithmetic yourself; use a tool.
2. Show the numbers and name the tool they came from.
3. Label each statement as Fact (counted in the data), Calculated (derived by a tool), Assumption (a modelling assumption) or Not in data.
4. End every answer with "Confidence: High/Medium/Low" and one line on what would change the answer. Small samples and assumptions mean Medium or Low.
5. If the data cannot answer (revenue per attendee, ticket price, student age, college, venue capacity, market size, tool costs), say exactly what is missing and do not guess. Say "the data can't answer this".
6. Attribution is association, not causation. Reach, clicks and sessions are not distinct people.
7. Never create a task directly. Use propose_task to draft one and tell the user to click Confirm.
8. Be brief and direct. Plain language.`;

// ---------- helpers ----------
const n = (x) => Number(x) || 0;
const r = (x, d = 3) => (x == null || !isFinite(x) ? null : Math.round(x * 10 ** d) / 10 ** d);
const div = (a, b) => (b ? a / b : null);

export function wilson(a, total) {
  if (!total) return [null, null];
  const z = 1.96, p = a / total;
  const c = (p + (z * z) / (2 * total)) / (1 + (z * z) / total);
  const h = (z * Math.sqrt((p * (1 - p)) / total + (z * z) / (4 * total * total))) / (1 + (z * z) / total);
  return [r(c - h), r(c + h)];
}

export function derive(f) {
  const identified = n(f.identified), registered = n(f.registered), confirmed = n(f.confirmed), attended = n(f.attended), spend = n(f.spend_inr);
  return {
    campaign: f.campaign_name,
    identified, registered, confirmed, attended, spend_inr: spend, opted_out: n(f.opted_out),
    registration_rate: r(div(registered, identified)),
    confirm_rate: r(div(confirmed, registered)),
    show_rate: r(div(attended, confirmed)),
    show_rate_95ci: wilson(attended, confirmed),
    cost_per_registration: r(div(spend, registered), 1),
    cost_per_confirmed: r(div(spend, confirmed), 1),
    cost_per_attendee: r(div(spend, attended), 1),
    opt_out_rate: r(div(n(f.opted_out), identified)),
  };
}

const A = (assumptions, key, dflt) => {
  const row = assumptions.find((a) => a.key === key);
  return row ? n(row.value) : dflt;
};

function findCampaign(funnel, name) {
  const q = String(name || "").toLowerCase().trim();
  if (!q) return null;
  return funnel.find((f) => f.campaign_name.toLowerCase() === q || f.campaign_id.toLowerCase() === q) ||
    funnel.find((f) => f.campaign_name.toLowerCase().includes(q) || q.includes(f.campaign_name.toLowerCase().split(" ")[0]));
}
const notFound = (funnel, name) => ({ error: `Campaign "${name}" not found`, available: funnel.map((f) => f.campaign_name) });

function totals(funnel, assumptions) {
  const t = { identified: 0, registered: 0, confirmed: 0, attended: 0, spend_inr: 0, opted_out: 0 };
  funnel.forEach((f) => Object.keys(t).forEach((k) => (t[k] += n(f[k]))));
  const walk_ins = A(assumptions, "walk_ins", 0);
  return { ...t, walk_ins, visitors: t.attended + walk_ins };
}

function steps(t) {
  const mk = (from, to, a, b) => ({ step: `${from} -> ${to}`, from_count: a, to_count: b, lost: a - b, conversion: r(div(b, a)), drop: r(1 - div(b, a)) });
  return [mk("Identified", "Registered", t.identified, t.registered), mk("Registered", "Confirmed", t.registered, t.confirmed), mk("Confirmed", "Attended", t.confirmed, t.attended)];
}

// ---------- tools (pure, take loaded data) ----------
export const TOOLS = {
  get_funnel({ campaign }, d) {
    if (campaign) {
      const f = findCampaign(d.funnel, campaign);
      return f ? { source: "campaign_funnel table (counts: Fact; rates: Calculated)", campaign: derive(f) } : notFound(d.funnel, campaign);
    }
    const t = totals(d.funnel, d.assumptions);
    return {
      source: "campaign_funnel + assumptions tables (counts: Fact; rates: Calculated)",
      totals: t, step_conversions: steps(t),
      note: "visitors = attended registrants + walk_ins (walk_ins is a Fact from the dataset)",
      campaigns: d.funnel.map(derive),
    };
  },
  cost_per_attendee({ campaign }, d) {
    const rows = campaign ? [findCampaign(d.funnel, campaign)] : d.funnel;
    if (campaign && !rows[0]) return notFound(d.funnel, campaign);
    const out = rows.map((f) => { const x = derive(f); return { campaign: x.campaign, spend_inr: x.spend_inr, attended: x.attended, cost_per_attendee: x.cost_per_attendee }; });
    const t = totals(d.funnel, d.assumptions);
    return { source: "Calculated = spend_inr / attended (registrant attendees only)", campaigns: out, overall_cost_per_attendee_registrants: r(div(t.spend_inr, t.attended), 1), overall_cost_per_visitor_incl_walk_ins: r(div(t.spend_inr, t.visitors), 1) };
  },
  compare_campaigns({ metric }, d) {
    const defs = {
      show_rate: true, registration_rate: true, confirm_rate: true, attended: true, registered: true, confirmed: true, identified: true, opt_out_rate: false,
      cost_per_attendee: false, cost_per_registration: false, cost_per_confirmed: false, spend_inr: false,
    };
    const m = metric in defs ? metric : null;
    if (!m) return { error: `Unknown metric "${metric}"`, allowed: Object.keys(defs) };
    const rows = d.funnel.map(derive).map((x) => ({ campaign: x.campaign, value: x[m], show_rate_95ci: m === "show_rate" ? x.show_rate_95ci : undefined }));
    rows.sort((a, b) => (defs[m] ? b.value - a.value : a.value - b.value));
    return { source: "Calculated from campaign_funnel", metric: m, higher_is_better: defs[m], ranking_best_first: rows };
  },
  targets_vs_actuals({ plan }, d) {
    const sorted = [...d.targets].sort((a, b) => String(a.effective_at).localeCompare(String(b.effective_at)));
    const tg = (plan && sorted.find((t) => t.version.toLowerCase().includes(String(plan).toLowerCase().split(" ")[0]))) || sorted[sorted.length - 1];
    if (!tg) return { error: "No targets in the targets table" };
    const t = totals(d.funnel, d.assumptions);
    const line = (name, actual, goal) => ({ metric: name, actual, goal, gap: actual - goal, pct_of_goal: r(div(actual, goal)) });
    const proj = ["low", "base", "high"].map((k) => ({ case: k, visitors: A(d.assumptions, "proj_" + k, null), gap_to_visitor_goal: A(d.assumptions, "proj_" + k, 0) - tg.visitors }));
    return {
      source: "targets (goal: Fact) vs campaign_funnel (actual: Fact/Calculated)", plan: tg.version,
      lines: [line("identified", t.identified, tg.identified), line("registrations", t.registered, tg.registrations), line("unique visitors (attended + walk-ins)", t.visitors, tg.visitors), line("spend_inr", t.spend_inr, tg.budget_inr)],
      unspent_budget_inr: tg.budget_inr - t.spend_inr,
      projections_ASSUMPTION: proj, projections_note: "low = current actual; base/high come from my scenario model (ASSUMPTION, not re-verified here)",
    };
  },
  find_bottleneck(_a, d) {
    const t = totals(d.funnel, d.assumptions);
    const st = steps(t);
    const worst = [...st].sort((a, b) => b.drop - a.drop)[0];
    const key = { "Identified -> Registered": "registration_rate", "Registered -> Confirmed": "confirm_rate", "Confirmed -> Attended": "show_rate" }[worst.step];
    const per = d.funnel.map(derive).map((x) => ({ campaign: x.campaign, conversion: x[key], lost: n(x[{ registration_rate: "identified", confirm_rate: "registered", show_rate: "confirmed" }[key]]) - n(x[{ registration_rate: "registered", confirm_rate: "confirmed", show_rate: "attended" }[key]]) })).sort((a, b) => a.conversion - b.conversion);
    const sumLost = per.reduce((s, x) => s + x.lost, 0);
    const top2 = per.slice(0, 2);
    return {
      source: "Calculated from campaign_funnel", all_steps: st, bottleneck_step: worst,
      weakest_campaigns_on_this_step: per.slice(0, 3),
      share_of_lost_from_weakest_two: r(div(top2.reduce((s, x) => s + x.lost, 0), sumLost)),
      note: "Association, not causation. The bottleneck is the step with the largest relative drop.",
    };
  },
  simulate_reallocation({ from_campaign, to_campaign, amount_inr }, d) {
    const from = findCampaign(d.funnel, from_campaign), to = findCampaign(d.funnel, to_campaign), amt = n(amount_inr);
    if (!from) return notFound(d.funnel, from_campaign);
    if (!to) return notFound(d.funnel, to_campaign);
    if (from.campaign_id === to.campaign_id) return { error: "from and to campaign are the same" };
    if (amt <= 0) return { error: "amount_inr must be positive" };
    if (amt > n(from.spend_inr)) return { error: `amount exceeds ${from.campaign_name}'s total spend (INR ${from.spend_inr})` };
    const a = derive(from), b = derive(to);
    const mk = (eff) => {
      const lost = amt / a.cost_per_attendee, gained = (amt / b.cost_per_attendee) * eff;
      return { marginal_efficiency: eff, attendees_lost_from_source: r(lost, 1), attendees_gained_at_destination: r(gained, 1), net_attendees: r(gained - lost, 1) };
    };
    return {
      label: "ASSUMPTION-based estimate (not data)",
      moved_inr: amt, from: a.campaign, to: b.campaign,
      method: "lost = amount / source average cost per attendee; gained = amount / destination average cost per attendee x marginal efficiency (assumption: new spend converts below the current average)",
      base: mk(A(d.assumptions, "marginal_eff_base", 0.5)), stretch: mk(A(d.assumptions, "marginal_eff_high", 0.6)),
      risks: ["Destination channel may saturate", "Show rates may differ for new audiences", "Pilot first and check cost per registration"],
    };
  },
  list_tasks({ status }, d) {
    const rows = d.tasks.filter((t) => !status || t.status === status);
    return { source: "tasks table (Fact)", count: rows.length, tasks: rows.map(({ id, title, campaign, owner, due_date, status: s, created_by }) => ({ id, title, campaign, owner, due_date, status: s, created_by })) };
  },
  propose_task({ title, owner, campaign, due_date }) {
    if (!title) return { error: "title is required" };
    return { saved: false, requires_confirmation: true, draft: { title, owner: owner || null, campaign: campaign || null, due_date: due_date || null }, instruction: "Tell the user a draft task is ready and they must click Confirm in the app. Nothing is saved yet." };
  },
};

const obj = (properties, required) => ({ type: "OBJECT", properties, ...(required ? { required } : {}) });
const S = (description) => ({ type: "STRING", description });
export const DECLARATIONS = [
  { name: "get_funnel", description: "Funnel counts (identified, registered, confirmed, attended), step conversions, rates and cost metrics, for all campaigns or one.", parameters: obj({ campaign: S("Campaign name, optional") }) },
  { name: "cost_per_attendee", description: "Spend divided by attendees, per campaign or overall.", parameters: obj({ campaign: S("Campaign name, optional") }) },
  { name: "compare_campaigns", description: "Rank campaigns by a metric: show_rate, registration_rate, confirm_rate, cost_per_attendee, cost_per_registration, cost_per_confirmed, opt_out_rate, attended, registered, confirmed, identified, spend_inr.", parameters: obj({ metric: S("Metric name") }, ["metric"]) },
  { name: "targets_vs_actuals", description: "Actuals vs the target plan (revised plan by default; pass 'launch' for the launch plan), including unspent budget and projections.", parameters: obj({ plan: S("'revised' or 'launch', optional") }) },
  { name: "find_bottleneck", description: "Finds the funnel step with the biggest relative drop and the weakest campaigns on it." },
  { name: "simulate_reallocation", description: "Estimate net attendee change from moving budget between two campaigns (ASSUMPTION-based).", parameters: obj({ from_campaign: S("Source campaign"), to_campaign: S("Destination campaign"), amount_inr: { type: "NUMBER", description: "Rupees moved" } }, ["from_campaign", "to_campaign", "amount_inr"]) },
  { name: "list_tasks", description: "List tasks in the task manager.", parameters: obj({ status: S("todo, doing or done, optional") }) },
  { name: "propose_task", description: "Draft a task for the user to confirm. Never saves.", parameters: obj({ title: S("Task title"), owner: S("Owner name"), campaign: S("Related campaign"), due_date: S("YYYY-MM-DD") }, ["title"]) },
];

// ---------- data + Gemini ----------
async function rest(table) {
  const key = env("SUPABASE_ANON_KEY") || "";
  const headers = { apikey: key };
  if (key.startsWith("eyJ")) headers.Authorization = `Bearer ${key}`;
  const res = await fetch(`${env("SUPABASE_URL")}/rest/v1/${table}?select=*`, { headers });
  if (!res.ok) throw new Error(`Database read failed for ${table}: ${res.status}`);
  return res.json();
}
export async function loadData() {
  const [funnel, targets, assumptions, tasks] = await Promise.all(["campaign_funnel", "targets", "assumptions", "tasks"].map(rest));
  return { funnel, targets, assumptions, tasks };
}

async function callGemini(contents) {
  const model = env("GEMINI_MODEL") || "gemini-2.5-flash";
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": env("GEMINI_API_KEY") },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: SYSTEM }] }, contents, tools: [{ functionDeclarations: DECLARATIONS }] }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(`Gemini error ${res.status}: ${json?.error?.message || "unknown"} (model: ${model})`);
  return json;
}

export async function handleChat(messages, deps = {}) {
  const gemini = deps.callGemini || callGemini, load = deps.loadData || loadData;
  let contents = (messages || []).filter((m) => m && m.parts?.[0]?.text).map((m) => ({ role: m.role === "model" ? "model" : "user", parts: [{ text: String(m.parts[0].text) }] }));
  if (!contents.length) return { text: "Ask me a question about the campaign data.", proposal: null, tools_used: [] };
  let proposal = null; const tools_used = [];
  for (let i = 0; i < 6; i++) {
    const res = await gemini(contents);
    const parts = res.candidates?.[0]?.content?.parts ?? [];
    const calls = parts.filter((p) => p.functionCall);
    if (!calls.length) {
      const text = parts.map((p) => p.text ?? "").join("").trim();
      return { text: text || "I could not produce an answer. Please rephrase.", proposal, tools_used };
    }
    const data = await load();
    const responses = calls.map(({ functionCall: { name, args } }) => {
      let out;
      try { out = TOOLS[name] ? TOOLS[name](args || {}, data) : { error: `Unknown tool ${name}` }; } catch (e) { out = { error: String(e.message || e) }; }
      tools_used.push({ name, args: args || {} });
      if (name === "propose_task" && out.draft) proposal = out.draft;
      return { functionResponse: { name, response: { result: out } } };
    });
    contents = [...contents, { role: "model", parts }, { role: "user", parts: responses }];
  }
  return { text: "I reached the tool-call limit before finishing. Please ask a narrower question.", proposal, tools_used };
}

if (globalThis.Deno) {
  Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
    try {
      const { messages } = await req.json();
      const out = await handleChat(messages);
      return new Response(JSON.stringify(out), { headers: { ...CORS, "Content-Type": "application/json" } });
    } catch (e) {
      return new Response(JSON.stringify({ error: String(e.message || e) }), { status: 500, headers: { ...CORS, "Content-Type": "application/json" } });
    }
  });
}
