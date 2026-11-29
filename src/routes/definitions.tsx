import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { growthDatasetQueryOptions } from "@/lib/growth-queries";
import { extractThresholds } from "@/lib/analytics";

export const Route = createFileRoute("/definitions")({
  loader: ({ context }) => context.queryClient.ensureQueryData(growthDatasetQueryOptions()),
  head: () => ({
    meta: [
      { title: "Data Definitions — Growth Center | CampusFest 2025" },
      {
        name: "description",
        content: "Metric definitions, formulas, and source tags (FROM DATA, CALCULATED, ASSUMPTION).",
      },
      { property: "og:title", content: "Data Definitions — Growth Center" },
      {
        property: "og:description",
        content: "How every CampusFest 2025 attendee growth metric is sourced or calculated.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DefinitionsPage,
});

type SourceTag = "FROM DATA" | "CALCULATED" | "ASSUMPTION";

interface MetricDefinition {
  metric: string;
  tag: SourceTag;
  source: string;
  definition: string;
}

function TagPill({ tag }: { tag: SourceTag }) {
  const cls =
    tag === "FROM DATA"
      ? "bg-tag-data-bg text-tag-data border-tag-data/25"
      : tag === "CALCULATED"
        ? "bg-tag-calc-bg text-tag-calc border-tag-calc/25"
        : "bg-tag-assumption-bg text-tag-assumption border-tag-assumption/25";
  return (
    <span className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wide ${cls}`}>
      {tag}
    </span>
  );
}

function DefinitionsPage() {
  const { data } = useSuspenseQuery(growthDatasetQueryOptions());
  const t = extractThresholds(data.assumptions);

  const definitions: MetricDefinition[] = [
    {
      metric: "Identified / Registered / Confirmed / Attended",
      tag: "FROM DATA",
      source: "campaign_funnel",
      definition: "Cumulative funnel stage headcounts recorded per campaign in the database.",
    },
    {
      metric: "Walk-ins",
      tag: "FROM DATA",
      source: "assumptions (key = walk_ins, base)",
      definition: "Recorded visitors who attended without a campaign registration; excluded from the registrant funnel.",
    },
    {
      metric: "Visitors",
      tag: "CALCULATED",
      source: "sum(campaign_funnel.attended) + walk_ins",
      definition: "Total registrants who attended plus recorded walk-ins. The funnel's last bar remains registrants who attended only.",
    },
    {
      metric: "Opted Out",
      tag: "FROM DATA",
      source: "campaign_funnel.opted_out",
      definition: "Recorded opted-out count for each campaign; attendance counts are not reduced again.",
    },
    {
      metric: "Spend (INR)",
      tag: "FROM DATA",
      source: "campaign_funnel.spend_inr",
      definition: "Total campaign expenditure in Indian Rupees.",
    },
    {
      metric: "Daily Spend & Registration Starts",
      tag: "FROM DATA",
      source: "daily_metrics",
      definition: "Daily time-series of spend_inr and registration_starts per campaign. Negative spend adjustments are retained exactly as supplied.",
    },
    {
      metric: "Impressions / Clicks / Reported Reach / Landing-page Sessions",
      tag: "FROM DATA",
      source: "daily_metrics",
      definition: "Daily campaign values imported from the supplied CSV. Reported reach is not treated as deduplicated event visitors.",
    },
    {
      metric: "Plan Targets (Revised / Launch)",
      tag: "FROM DATA",
      source: "targets",
      definition: "Benchmark goals for identified, registrations, total visitors (including walk-ins), and budget_inr by plan version.",
    },
    {
      metric: "Step Conversion Rates (Reg/Id, Conf/Reg)",
      tag: "CALCULATED",
      source: "campaign_funnel",
      definition: "registered / identified and confirmed / registered. Shown as — when denominator is 0.",
    },
    {
      metric: "Show Rate & 95% Wilson Interval",
      tag: "CALCULATED",
      source: "campaign_funnel (attended, confirmed)",
      definition:
        "Point estimate p = attended / confirmed with 95% Wilson score bounds (z = 1.96) to account for sample size uncertainty.",
    },
    {
      metric: "Small Sample Flag",
      tag: "CALCULATED",
      source: "campaign_funnel.confirmed + assumptions",
      definition: `Flagged when confirmed < ${t.smallSampleCutoff}. Threshold is editable in Assumptions.`,
    },
    {
      metric: "Cost per Attendee (CPA)",
      tag: "CALCULATED",
      source: "campaign_funnel (spend_inr, attended)",
      definition: "spend_inr / attended. Undefined (—) when attended = 0.",
    },
    {
      metric: "Funnel Bottleneck",
      tag: "CALCULATED",
      source: "Aggregate campaign_funnel totals",
      definition:
        "Consecutive stage transition (Identified→Registered, Registered→Confirmed, Confirmed→Attended) with the largest percentage drop.",
    },
    {
      metric: "Decision Badge (SCALE / CHANGE / STOP / HOLD)",
      tag: "CALCULATED",
      source: "campaign_funnel + assumptions",
      definition: `Evaluated in order: SCALE if CPA <= Rs ${t.scaleMaxCpa} and Wilson 95% lower bound >= ${t.scaleMinShowLb}%; CHANGE if show rate < ${t.changeMaxShow}%; STOP if CPA > Rs ${t.stopMinCpa}; else HOLD.`,
    },
    {
      metric: "Projected Outcome — Low Visitors",
      tag: "CALCULATED",
      source: "sum(campaign_funnel.attended) + walk_ins",
      definition: "Current actual Visitors with no improvement; updates with recorded attendance and walk-ins.",
    },
    {
      metric: "Projected Outcome — Base / High Visitors",
      tag: "ASSUMPTION",
      source: "assumptions (key = projected_visitors)",
      definition:
        "Supplied ASSUMPTION-based model estimates for total final event visitors. Not actual attendance and not extrapolated automatically.",
    },
    {
      metric: "Decision Rule Thresholds",
      tag: "ASSUMPTION",
      source: "assumptions (type = threshold)",
      definition:
        "Editable cutoffs controlling SCALE, CHANGE, STOP badges and the small-sample flag. Edit under Campaigns & Tasks.",
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-foreground">Data Definitions</h1>
          <p className="text-xs text-muted-foreground">
            Audit trail of every metric shown in Growth Center, tagged by origin.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <TagPill tag="FROM DATA" />
          <TagPill tag="CALCULATED" />
          <TagPill tag="ASSUMPTION" />
        </div>
      </div>

      <div className="overflow-x-auto rounded-md border border-border bg-card">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-border bg-muted/50 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="px-3 py-2">Metric</th>
              <th className="px-3 py-2">Origin</th>
              <th className="px-3 py-2">Source</th>
              <th className="px-3 py-2">Definition / Formula</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {definitions.map((d) => (
              <tr key={d.metric} className="hover:bg-muted/30">
                <td className="px-3 py-2.5 font-medium text-foreground">{d.metric}</td>
                <td className="whitespace-nowrap px-3 py-2.5">
                  <TagPill tag={d.tag} />
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[11px] text-muted-foreground">
                  {d.source}
                </td>
                <td className="px-3 py-2.5 leading-relaxed text-foreground/90">{d.definition}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}