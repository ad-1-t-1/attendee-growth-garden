import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { AlertTriangle, TrendingDown } from "lucide-react";
import { growthDatasetQueryOptions } from "@/lib/growth-queries";
import {
  aggregateDailyMetrics,
  computeCampaignMetrics,
  computeFunnelSummary,
  computeVisitorOutcomes,
  extractThresholds,
  formatInr,
  formatInt,
  formatPct,
  type DecisionBadge,
} from "@/lib/analytics";
import { DailyTrendChart, FunnelBarChart } from "@/components/DashboardCharts";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(growthDatasetQueryOptions()),
  head: () => ({
    meta: [
      { title: "Dashboard — Growth Center | CampusFest 2025" },
      {
        name: "description",
        content: "CampusFest 2025 attendee growth funnel, targets vs actuals, Wilson show rates, and campaign decisions.",
      },
      { property: "og:title", content: "Dashboard — Growth Center | CampusFest 2025" },
      {
        property: "og:description",
        content: "Live attendee funnel, SCALE/CHANGE/STOP/HOLD campaign diagnostics, and daily trends.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DashboardPage,
});

function DecisionPill({ badge }: { badge: DecisionBadge }) {
  const cls =
    badge === "SCALE"
      ? "bg-status-scale-bg text-status-scale border-status-scale/30"
      : badge === "CHANGE"
        ? "bg-status-change-bg text-status-change border-status-change/30"
        : badge === "STOP"
          ? "bg-status-stop-bg text-status-stop border-status-stop/30"
          : "bg-status-hold-bg text-status-hold border-status-hold/30";
  return (
    <span className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider ${cls}`}>
      {badge}
    </span>
  );
}

function DashboardPage() {
  const { data } = useSuspenseQuery(growthDatasetQueryOptions());
  const [planVersion, setPlanVersion] = useState<"revised" | "launch">("revised");
  const [trendCampaign, setTrendCampaign] = useState<string>("ALL");

  const thresholds = extractThresholds(data.assumptions);
  const summary = computeFunnelSummary(data.funnels);
  const campaignRows = data.funnels.map((f) => computeCampaignMetrics(f, thresholds));
  const activeTarget =
    data.targets.find((t) => t.version === planVersion) ?? data.targets[0] ?? null;
  const visitors = computeVisitorOutcomes(summary, data.assumptions);
  const projection = visitors.projection;
  const dailyPoints = aggregateDailyMetrics(data.dailyMetrics, trendCampaign);

  const kpis = activeTarget
    ? [
        {
          label: "Identified",
          actual: summary.identified,
          target: activeTarget.identified,
          fmt: formatInt,
        },
        {
          label: "Registrations",
          actual: summary.registered,
          target: activeTarget.registrations,
          fmt: formatInt,
        },
        {
          label: "Visitors",
          actual: visitors.actual,
          target: activeTarget.visitors,
          fmt: formatInt,
        },
        {
          label: "Spend vs Budget",
          actual: summary.spendInr,
          target: Number(activeTarget.budget_inr),
          fmt: formatInr,
        },
      ]
    : [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-foreground">
            Attendee Growth Dashboard
          </h1>
          <p className="text-xs text-muted-foreground">
            CampusFest 2025 · Challenge A · All metrics computed live from database tables
          </p>
        </div>

        <div
          role="group"
          aria-label="Target plan version"
          className="inline-flex rounded-md border border-border bg-card p-0.5 text-xs"
        >
          {(["revised", "launch"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setPlanVersion(v)}
              className={`rounded px-2.5 py-1 font-medium capitalize transition-colors ${
                planVersion === v
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {v} Plan
            </button>
          ))}
        </div>
      </div>

      {/* Targets vs Actuals */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => {
          const pct = k.target > 0 ? k.actual / k.target : 0;
          const clamped = Math.min(100, Math.round(pct * 100));
          return (
            <div key={k.label} className="rounded-md border border-border bg-card p-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {k.label}
                </span>
                <span className="font-mono text-xs font-semibold text-foreground tnum">
                  {(pct * 100).toFixed(1)}%
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5 tnum">
                <span className="whitespace-nowrap text-lg font-bold text-foreground">
                  {k.fmt(k.actual)}
                </span>
                <span className="whitespace-nowrap text-xs text-muted-foreground">
                  / {k.fmt(k.target)}
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${clamped}%` }}
                />
              </div>
              {k.label === "Visitors" && (
                <p className="mt-1.5 text-[10px] text-muted-foreground">
                  {formatInt(summary.attended)} registrants attended + {formatInt(visitors.walkIns)} walk-ins
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Funnel + Bottleneck + Projected Outcome */}
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <FunnelBarChart summary={summary} />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:col-span-5 xl:grid-cols-1">
          {/* Bottleneck Card */}
          <div className="rounded-md border border-border bg-card p-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-foreground">
                <TrendingDown className="h-3.5 w-3.5 text-status-stop" />
                Primary Bottleneck
              </span>
              <span className="rounded border border-tag-calc/25 bg-tag-calc-bg px-1.5 py-0.5 font-mono text-[10px] font-semibold text-tag-calc">
                CALCULATED
              </span>
            </div>
            {summary.bottleneck ? (
              <div className="mt-2 space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  {summary.bottleneck.fromLabel} → {summary.bottleneck.toLabel}
                </p>
                <div className="flex items-baseline gap-3 font-mono text-xs tnum">
                  <span className="text-base font-bold text-status-stop">
                    -{formatPct(summary.bottleneck.dropRate)} drop
                  </span>
                  <span className="text-muted-foreground">
                    ({formatInt(summary.bottleneck.dropCount)} lost of{" "}
                    {formatInt(summary.bottleneck.fromValue)})
                  </span>
                </div>
              </div>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">Add funnel data to compute.</p>
            )}
          </div>

          {/* Projected Outcome Card */}
          <div className="rounded-md border border-border bg-card p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-foreground">
                Projected Outcome (Visitors)
              </span>
              <span className="rounded border border-tag-assumption/25 bg-tag-assumption-bg px-1.5 py-0.5 font-mono text-[10px] font-semibold text-tag-assumption">
                ASSUMPTION
              </span>
            </div>
            {projection ? (
              <div className="mt-2 grid grid-cols-3 gap-2 tnum">
                <div className="rounded bg-muted/50 px-2 py-1.5">
                  <div className="text-[10px] uppercase text-muted-foreground">Low</div>
                  <div className="font-mono text-sm font-semibold text-foreground">
                    {formatInt(Number(projection.low))}
                  </div>
                  <div className="mt-1 text-[9px] text-tag-data">CURRENT ACTUAL · NO IMPROVEMENT</div>
                </div>
                <div className="rounded border border-primary/25 bg-accent/60 px-2 py-1.5">
                  <div className="text-[10px] uppercase text-primary">Base</div>
                  <div className="font-mono text-sm font-bold text-foreground">
                    {formatInt(Number(projection.base))}
                  </div>
                  <div className="mt-1 text-[9px] text-tag-assumption">ASSUMPTION</div>
                </div>
                <div className="rounded bg-muted/50 px-2 py-1.5">
                  <div className="text-[10px] uppercase text-muted-foreground">High</div>
                  <div className="font-mono text-sm font-semibold text-foreground">
                    {formatInt(Number(projection.high))}
                  </div>
                  <div className="mt-1 text-[9px] text-tag-assumption">ASSUMPTION</div>
                </div>
              </div>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">No projection row found.</p>
            )}
            {projection && activeTarget && (
              <p className="mt-2 text-[11px] text-muted-foreground tnum">
                Base vs {planVersion} target ({formatInt(activeTarget.visitors)}):{" "}
                <strong className="text-foreground">
                  {Number(projection.base) - activeTarget.visitors >= 0 ? "+" : ""}
                  {formatInt(Number(projection.base) - activeTarget.visitors)}
                </strong>
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Campaign Performance Table */}
      <div className="rounded-md border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Campaign Performance & Decisions
            </h2>
            <p className="font-mono text-[10px] text-muted-foreground">
              SCALE: CPA ≤ Rs {thresholds.scaleMaxCpa} & LB ≥ {thresholds.scaleMinShowLb}% · CHANGE:
              Show &lt; {thresholds.changeMaxShow}% · STOP: CPA &gt; Rs {thresholds.stopMinCpa} ·
              Small sample: Conf &lt; {thresholds.smallSampleCutoff}
            </p>
          </div>
          <Link to="/campaigns" className="text-xs font-medium text-primary hover:underline">
            Edit campaigns & thresholds →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="px-2.5 py-2">Campaign</th>
                <th className="px-2.5 py-2 text-right">Id</th>
                <th className="px-2.5 py-2 text-right">Reg (Reg/Id)</th>
                <th className="px-2.5 py-2 text-right">Conf (Conf/Reg)</th>
                <th className="px-2.5 py-2 text-right">Attended</th>
                <th className="px-2.5 py-2 text-right">Opted Out</th>
                <th className="px-2.5 py-2 text-right">Show Rate (95% Wilson)</th>
                <th className="px-2.5 py-2 text-right">Spend</th>
                <th className="px-2.5 py-2 text-right">CPA</th>
                <th className="px-2.5 py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border tnum">
              {campaignRows.map((row) => (
                <tr key={row.funnel.id} className="hover:bg-muted/30">
                  <td className="px-2.5 py-2 font-medium text-foreground">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span>{row.funnel.campaign_name}</span>
                      {row.smallSample && (
                        <span
                          title={`Confirmed (${row.funnel.confirmed}) < ${thresholds.smallSampleCutoff}`}
                          className="inline-flex items-center gap-0.5 rounded border border-status-change/30 bg-status-change-bg px-1 py-0.5 font-mono text-[9px] font-semibold text-status-change"
                        >
                          <AlertTriangle className="h-2.5 w-2.5" />
                          small sample
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-2.5 py-2 text-right">{formatInt(row.funnel.identified)}</td>
                  <td className="whitespace-nowrap px-2.5 py-2 text-right">
                    {formatInt(row.funnel.registered)}{" "}
                    <span className="font-mono text-[10px] text-muted-foreground">
                      ({formatPct(row.regPerId)})
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2 text-right">
                    {formatInt(row.funnel.confirmed)}{" "}
                    <span className="font-mono text-[10px] text-muted-foreground">
                      ({formatPct(row.confPerReg)})
                    </span>
                  </td>
                  <td className="px-2.5 py-2 text-right font-semibold">
                    {formatInt(row.funnel.attended)}
                  </td>
                  <td className="px-2.5 py-2 text-right">{formatInt(row.funnel.opted_out)}</td>
                  <td className="whitespace-nowrap px-2.5 py-2 text-right font-mono text-[11px]">
                    {row.showWilson ? (
                      <>
                        <span className="font-semibold text-foreground">
                          {formatPct(row.showWilson.rate)}
                        </span>{" "}
                        <span className="text-[10px] text-muted-foreground">
                          [{formatPct(row.showWilson.lower)}–{formatPct(row.showWilson.upper)}]
                        </span>
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2 text-right">
                    {formatInr(Number(row.funnel.spend_inr))}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2 text-right font-mono font-semibold">
                    {row.cpa !== null ? formatInr(row.cpa) : "—"}
                  </td>
                  <td className="px-2.5 py-2 text-right">
                    <DecisionPill badge={row.badge} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Daily Trend Chart */}
      <DailyTrendChart
        points={dailyPoints}
        campaigns={data.campaigns.map((c) => c.name)}
        selectedCampaign={trendCampaign}
        onSelectCampaign={setTrendCampaign}
      />
    </div>
  );
}
