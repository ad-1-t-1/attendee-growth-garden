# Attendee Growth Garden

Build "Growth Center" for CampusFest 2025 (Challenge A, attendee growth) using my connected Supabase. React + Tailwind, simple dense analyst-style UI. No login.

TABLES: campaigns, campaign_funnel(campaign_name, identified, registered, confirmed, attended, spend_inr), daily_metrics(campaign_name, date, spend_inr, registration_starts), targets(version, identified, registrations, visitors, budget_inr), tasks(id, title, campaign, owner, due_date, status, created_at), assumptions(key, label, low, base, high, type). All metrics are computed from these tables in code.

PAGES

1. Dashboard: funnel chart (identified > registered > confirmed > attended); targets vs actuals (revised plan 3,600 / 3,200 / 2,200 / Rs 3,00,000, with launch-plan toggle); campaign table with conversion at each step, cost per attendee, and show rate with a 95% Wilson interval and a "small sample" flag when confirmed < 200; bottleneck card (biggest drop between stages); SCALE/CHANGE/STOP/HOLD badge per campaign (SCALE if cost per attendee <= 100 and show-rate lower bound >= 80%; CHANGE if show rate < 70%; STOP if cost per attendee > 300; else HOLD; thresholds editable in assumptions); Projected outcome card showing low/base/high visitors from assumptions, labelled ASSUMPTION; trend line chart from daily_metrics with a campaign filter.

2. Campaigns & Tasks: add/edit/delete campaigns, funnel numbers and tasks (owner, due date, status). Every save persists to Supabase and the dashboard updates immediately.

3. Data definitions: how each metric is defined, with labels FROM DATA / CALCULATED / ASSUMPTION.

4. Chat panel docked on every page (will call an Edge Function named "chat" that I will add next).

Never put API keys in frontend code.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/8326c101-0ffe-4739-99c7-15fccf8084e3).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
