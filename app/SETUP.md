# Growth Center: setup (about 30-40 minutes)

Files: `index.html` (the app), `config.js` (your public Supabase settings), `supabase_setup.sql` (tables + real data),
`supabase/functions/chat/index.ts` (chatbot backend).

## 1. Create the tables and load the data (5 min)
1. Supabase > your project > **SQL Editor** > **New query**.
2. Paste ALL of `supabase_setup.sql` > **Run**. (Safe to re-run: it resets the tables.)
3. **Table Editor** should show campaign_funnel (7 rows), daily_metrics (481), targets (2), assumptions (11), tasks (0).

## 2. Put your public keys in config.js (2 min)
Supabase > **Project Settings > API**. Copy the **Project URL** and the **anon** (or **publishable**) key into `config.js`.
NEVER use the service_role key, and never put the Gemini key in any file.

## 3. Deploy the chatbot function (10 min)
1. Supabase > **Edge Functions** > **Deploy a new function** > **Via Editor**. Name it exactly `chat`.
2. Paste all of `supabase/functions/chat/index.ts` > **Deploy**.
3. Open the function's settings and turn **Verify JWT** OFF (needed when the project uses publishable keys; the function only reads data and calls Gemini).
4. **Edge Functions > Secrets** > add `GEMINI_API_KEY` = your key from aistudio.google.com/apikey.
   Optional secret `GEMINI_MODEL` if the default `gemini-2.5-flash` is not available to you (check the model list in AI Studio).

## 4. Publish with GitHub Pages (10 min)
1. In your GitHub repo `campusfest-growth-center` > **Add file > Upload files**: upload `index.html`, `config.js`, `supabase_setup.sql` and the folder `supabase/functions/chat/index.ts` to the repo ROOT. Commit.
2. **Settings > Pages** > Source: **Deploy from a branch** > branch `main`, folder `/ (root)` > Save.
3. After 1-2 minutes the site is at `https://YOUR-USERNAME.github.io/campusfest-growth-center/`.

## 5. Test (10 min)
1. Dashboard shows Identified 3,500, Registrations 2,800, Visitors 2,050, Spend Rs 2,74,000; bottleneck = Confirmed -> Attended.
2. Campaigns & Tasks: change a number, Save, go back to the dashboard: it updates. Refresh the page: it persists.
3. Chat: "What is the funnel for Paid Social?" (expect 960 / 680 / 580 / 340) then follow-up "and the best channel by show rate?" then "What is revenue per attendee?" (expect: the data can't answer).
4. Workflow: "Why are we behind?" > "Which channel should we cut?" > "Create a task for that" > click Confirm > check the task appears.

## What I tested before handing this over (honest)
- 18 automated checks on the chatbot tools and tool-calling loop, run with the real data and a scripted fake Gemini: all passed.
- 19 automated browser checks on the dashboard (numbers, badges, plan toggle, editing data, validation, task add/update, chat follow-up history, Confirm-before-save) against a fake in-memory database: all passed.
- NOT tested: your real Supabase project, the live Gemini API, and GitHub Pages. Step 5 is that test; record real pass/fail in your README.

## Known limitations (put in README)
- Demo security: the public key can read data and edit funnel numbers, assumptions and tasks (Row Level Security is open for those tables; no login).
- The chat function has JWT verification off and uses your Gemini key: anyone with the site link can spend your free quota.
- Base (2,290) and stretch (2,640) projections come from a separate scenario workbook and are assumptions, not re-verified here.
- Dashboard and chatbot compute metrics with the same formulas in two places (index.html, index.ts); keep them in sync.
- Data is synthetic; attribution is association, not causation; venue capacity and market size are not in the data.
