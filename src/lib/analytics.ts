import type { Tables } from "@/integrations/supabase/types";

export type CampaignRow = Tables<"campaigns">;
export type FunnelRow = Tables<"campaign_funnel">;
export type DailyMetricRow = Tables<"daily_metrics">;
export type TargetRow = Tables<"targets">;
export type TaskRow = Tables<"tasks">;
export type AssumptionRow = Tables<"assumptions">;

export type DecisionBadge = "SCALE" | "CHANGE" | "STOP" | "HOLD";

export interface DecisionThresholds {
  scaleMaxCpa: number;
  scaleMinShowLb: number; // percentage 0..100
  changeMaxShow: number; // percentage 0..100
  stopMinCpa: number;
  smallSampleCutoff: number;
}

export const DEFAULT_THRESHOLDS: DecisionThresholds = {
  scaleMaxCpa: 100,
  scaleMinShowLb: 80,
  changeMaxShow: 70,
  stopMinCpa: 300,
  smallSampleCutoff: 200,
};

// Existing decision rules remain editable without inserting sample scenario rows.
export const DEFAULT_THRESHOLD_ROWS: AssumptionRow[] = [
  ["scale_max_cpa", "SCALE max CPA (INR)", DEFAULT_THRESHOLDS.scaleMaxCpa],
  ["scale_min_show_lb", "SCALE min show-rate 95% LB (%)", DEFAULT_THRESHOLDS.scaleMinShowLb],
  ["change_max_show", "CHANGE max show rate (%)", DEFAULT_THRESHOLDS.changeMaxShow],
  ["stop_min_cpa", "STOP min CPA (INR)", DEFAULT_THRESHOLDS.stopMinCpa],
  ["small_sample_n", "Small sample cutoff (confirmed)", DEFAULT_THRESHOLDS.smallSampleCutoff],
].map(([key, label, value]) => ({
  id: String(key), key: String(key), label: String(label), type: "threshold",
  low: Number(value), base: Number(value), high: Number(value),
}));

export function computeVisitorOutcomes(summary: Pick<FunnelSummary, "attended">, assumptions: AssumptionRow[]) {
  const walkIns = Number(assumptions.find((a) => a.key === "walk_ins")?.base ?? 0);
  const actual = summary.attended + walkIns;
  const projection = assumptions.find((a) => a.key === "projected_visitors");
  return {
    walkIns,
    actual,
    projection: projection ? { low: actual, base: Number(projection.base), high: Number(projection.high) } : null,
  };
}

export interface WilsonResult {
  rate: number;
  lower: number;
  upper: number;
}

/** 95% Wilson score interval for binomial proportion k / n. */
export function wilsonInterval(successes: number, trials: number, z = 1.96): WilsonResult | null {
  if (trials <= 0 || successes < 0) return null;
  const k = Math.min(successes, trials);
  const p = k / trials;
  const z2 = z * z;
  const denom = 1 + z2 / trials;
  const center = (p + z2 / (2 * trials)) / denom;
  const margin = (z * Math.sqrt((p * (1 - p) + z2 / (4 * trials)) / trials)) / denom;
  return {
    rate: p,
    lower: Math.max(0, center - margin),
    upper: Math.min(1, center + margin),
  };
}

export function extractThresholds(assumptions: AssumptionRow[]): DecisionThresholds {
  const byKey = new Map(assumptions.map((a) => [a.key, Number(a.base)]));
  return {
    scaleMaxCpa: byKey.get("scale_max_cpa") ?? DEFAULT_THRESHOLDS.scaleMaxCpa,
    scaleMinShowLb: byKey.get("scale_min_show_lb") ?? DEFAULT_THRESHOLDS.scaleMinShowLb,
    changeMaxShow: byKey.get("change_max_show") ?? DEFAULT_THRESHOLDS.changeMaxShow,
    stopMinCpa: byKey.get("stop_min_cpa") ?? DEFAULT_THRESHOLDS.stopMinCpa,
    smallSampleCutoff: byKey.get("small_sample_n") ?? DEFAULT_THRESHOLDS.smallSampleCutoff,
  };
}

export function classifyCampaign(
  params: {
    cpa: number | null;
    showRate: number | null;
    showRateLower: number | null;
    attended: number;
    spendInr: number;
  },
  thresholds: DecisionThresholds,
): DecisionBadge {
  const { cpa, showRate, showRateLower, attended, spendInr } = params;

  if (
    cpa !== null &&
    cpa <= thresholds.scaleMaxCpa &&
    showRateLower !== null &&
    showRateLower * 100 >= thresholds.scaleMinShowLb
  ) {
    return "SCALE";
  }
  if (showRate !== null && showRate * 100 < thresholds.changeMaxShow) {
    return "CHANGE";
  }
  if ((cpa !== null && cpa > thresholds.stopMinCpa) || (attended === 0 && spendInr > 0)) {
    return "STOP";
  }
  return "HOLD";
}

export interface CampaignComputed {
  funnel: FunnelRow;
  regPerId: number | null;
  confPerReg: number | null;
  showRate: number | null;
  showWilson: WilsonResult | null;
  cpa: number | null;
  smallSample: boolean;
  badge: DecisionBadge;
}

export function computeCampaignMetrics(
  funnel: FunnelRow,
  thresholds: DecisionThresholds,
): CampaignComputed {
  const spendInr = Number(funnel.spend_inr);
  const regPerId = funnel.identified > 0 ? funnel.registered / funnel.identified : null;
  const confPerReg = funnel.registered > 0 ? funnel.confirmed / funnel.registered : null;
  const showWilson = wilsonInterval(funnel.attended, funnel.confirmed);
  const showRate = showWilson ? showWilson.rate : null;
  const cpa = funnel.attended > 0 ? spendInr / funnel.attended : null;
  const smallSample = funnel.confirmed < thresholds.smallSampleCutoff;
  const badge = classifyCampaign(
    {
      cpa,
      showRate,
      showRateLower: showWilson ? showWilson.lower : null,
      attended: funnel.attended,
      spendInr,
    },
    thresholds,
  );

  return { funnel, regPerId, confPerReg, showRate, showWilson, cpa, smallSample, badge };
}

export interface StageTransition {
  fromLabel: string;
  toLabel: string;
  fromValue: number;
  toValue: number;
  conversionRate: number | null;
  dropCount: number;
  dropRate: number | null;
}

export interface FunnelSummary {
  identified: number;
  registered: number;
  confirmed: number;
  attended: number;
  spendInr: number;
  transitions: StageTransition[];
  bottleneck: StageTransition | null;
}

export function computeFunnelSummary(rows: FunnelRow[]): FunnelSummary {
  const identified = rows.reduce((s, r) => s + r.identified, 0);
  const registered = rows.reduce((s, r) => s + r.registered, 0);
  const confirmed = rows.reduce((s, r) => s + r.confirmed, 0);
  const attended = rows.reduce((s, r) => s + r.attended, 0);
  const spendInr = rows.reduce((s, r) => s + Number(r.spend_inr), 0);

  const pairs: Array<[string, number, string, number]> = [
    ["Identified", identified, "Registered", registered],
    ["Registered", registered, "Confirmed", confirmed],
    ["Confirmed", confirmed, "Attended", attended],
  ];

  const transitions: StageTransition[] = pairs.map(([fromLabel, fromValue, toLabel, toValue]) => {
    const conversionRate = fromValue > 0 ? toValue / fromValue : null;
    const dropCount = Math.max(0, fromValue - toValue);
    const dropRate = fromValue > 0 ? dropCount / fromValue : null;
    return { fromLabel, toLabel, fromValue, toValue, conversionRate, dropCount, dropRate };
  });

  const valid = transitions.filter((t) => t.dropRate !== null);
  const bottleneck =
    valid.length > 0
      ? valid.reduce((worst, cur) => ((cur.dropRate ?? 0) > (worst.dropRate ?? 0) ? cur : worst))
      : null;

  return { identified, registered, confirmed, attended, spendInr, transitions, bottleneck };
}

export interface DailyPoint {
  date: string;
  spend_inr: number;
  registration_starts: number;
}

export function aggregateDailyMetrics(
  rows: DailyMetricRow[],
  campaignFilter: string,
): DailyPoint[] {
  const filtered =
    campaignFilter === "ALL" ? rows : rows.filter((r) => r.campaign_name === campaignFilter);
  const map = new Map<string, DailyPoint>();
  for (const r of filtered) {
    const existing = map.get(r.date);
    if (existing) {
      existing.spend_inr += Number(r.spend_inr);
      existing.registration_starts += r.registration_starts;
    } else {
      map.set(r.date, {
        date: r.date,
        spend_inr: Number(r.spend_inr),
        registration_starts: r.registration_starts,
      });
    }
  }
  return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
}

export function formatInt(value: number): string {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Math.round(value));
}

export function formatInr(value: number): string {
  return `Rs ${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Math.round(value))}`;
}

export function formatPct(ratio: number | null, decimals = 1): string {
  if (ratio === null || Number.isNaN(ratio)) return "—";
  return `${(ratio * 100).toFixed(decimals)}%`;
}