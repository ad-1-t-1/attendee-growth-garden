import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  formatInr,
  formatInt,
  formatPct,
  type DailyPoint,
  type FunnelSummary,
} from "@/lib/analytics";

export function FunnelBarChart({ summary }: { summary: FunnelSummary }) {
  const data = [
    { stage: "Identified", count: summary.identified, fill: "var(--chart-1)" },
    { stage: "Registered", count: summary.registered, fill: "var(--chart-2)" },
    { stage: "Confirmed", count: summary.confirmed, fill: "var(--chart-3)" },
    { stage: "Attended", count: summary.attended, fill: "var(--status-scale)" },
  ];

  return (
    <div className="rounded-md border border-border bg-card p-3">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">
          Attendee Funnel
        </h2>
        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-foreground tnum">
          {summary.transitions.map((t) => (
            <span key={`${t.fromLabel}-${t.toLabel}`}>
              {t.fromLabel.slice(0, 3)}→{t.toLabel.slice(0, 3)}{" "}
              <strong className="text-foreground">{formatPct(t.conversionRate)}</strong>
            </span>
          ))}
        </div>
      </div>
      <div className="h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: 20, left: 10, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
            <XAxis type="number" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
            <YAxis
              type="category"
              dataKey="stage"
              width={78}
              tick={{ fontSize: 11, fill: "var(--foreground)" }}
            />
            <Tooltip
              formatter={(value: number) => [formatInt(value), "Count"]}
              contentStyle={{
                backgroundColor: "var(--card)",
                borderColor: "var(--border)",
                fontSize: "12px",
              }}
            />
            <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={24} isAnimationActive={false}>
              {data.map((entry) => (
                <Cell key={entry.stage} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function DailyTrendChart({
  points,
  campaigns,
  selectedCampaign,
  onSelectCampaign,
}: {
  points: DailyPoint[];
  campaigns: string[];
  selectedCampaign: string;
  onSelectCampaign: (value: string) => void;
}) {
  return (
    <div className="rounded-md border border-border bg-card p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">
            Daily Trend (Spend & Registration Starts)
          </h2>
          <p className="text-[11px] text-muted-foreground">Source: daily_metrics</p>
        </div>
        <select
          aria-label="Filter trend by campaign"
          value={selectedCampaign}
          onChange={(e) => onSelectCampaign(e.target.value)}
          className="h-7 rounded border border-input bg-background px-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
        >
          <option value="ALL">All Campaigns</option>
          {campaigns.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </div>

      {points.length === 0 ? (
        <div className="flex h-52 items-center justify-center text-xs text-muted-foreground">
          No daily metrics recorded for this selection.
        </div>
      ) : (
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={points} margin={{ top: 8, right: 16, left: 4, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} />
              <YAxis
                yAxisId="left"
                tick={{ fontSize: 10, fill: "var(--chart-1)" }}
                width={42}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                tick={{ fontSize: 10, fill: "var(--chart-2)" }}
                width={52}
              />
              <Tooltip
                formatter={(value: number, name: string) =>
                  name === "Spend (INR)" ? [formatInr(value), name] : [formatInt(value), name]
                }
                contentStyle={{
                  backgroundColor: "var(--card)",
                  borderColor: "var(--border)",
                  fontSize: "12px",
                }}
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="registration_starts"
                name="Reg Starts"
                stroke="var(--chart-1)"
                strokeWidth={2}
                dot={{ r: 2.5 }}
                isAnimationActive={false}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="spend_inr"
                name="Spend (INR)"
                stroke="var(--chart-2)"
                strokeWidth={2}
                dot={{ r: 2.5 }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}