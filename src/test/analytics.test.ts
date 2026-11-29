import { describe, expect, it } from "vitest";
import {
  DEFAULT_THRESHOLDS,
  classifyCampaign,
  computeCampaignMetrics,
  computeFunnelSummary,
  computeVisitorOutcomes,
  wilsonInterval,
  type FunnelRow,
  type AssumptionRow,
} from "@/lib/analytics";

function makeFunnel(overrides: Partial<FunnelRow>): FunnelRow {
  return {
    id: "f-1",
    campaign_name: "Test Campaign",
    identified: 500,
    registered: 400,
    confirmed: 300,
    attended: 250,
    opted_out: 0,
    spend_inr: 20000,
    updated_at: "2025-10-09T00:00:00Z",
    ...overrides,
  };
}

describe("Growth Center analytics rules", () => {
  it("computes 95% Wilson interval accurately", () => {
    const res = wilsonInterval(540, 620);
    expect(res).not.toBeNull();
    if (!res) throw new Error("Expected a Wilson interval");
    expect(res.rate).toBeCloseTo(540 / 620, 4);
    expect(res.lower).toBeCloseTo(0.8423, 3);
    expect(res.upper).toBeCloseTo(0.8951, 3);
    expect(wilsonInterval(0, 0)).toBeNull();
  });

  it("flags small sample when confirmed < 200", () => {
    const small = computeCampaignMetrics(makeFunnel({ confirmed: 199, attended: 160 }), DEFAULT_THRESHOLDS);
    const ok = computeCampaignMetrics(makeFunnel({ confirmed: 200, attended: 160 }), DEFAULT_THRESHOLDS);
    expect(small.smallSample).toBe(true);
    expect(ok.smallSample).toBe(false);
  });

  it("assigns SCALE when CPA <= 100 and Wilson lower bound >= 80%", () => {
    const badge = classifyCampaign(
      { cpa: 85, showRate: 0.87, showRateLower: 0.82, attended: 500, spendInr: 42500 },
      DEFAULT_THRESHOLDS,
    );
    expect(badge).toBe("SCALE");
  });

  it("assigns CHANGE when show rate < 70%", () => {
    const badge = classifyCampaign(
      { cpa: 90, showRate: 0.65, showRateLower: 0.59, attended: 150, spendInr: 13500 },
      DEFAULT_THRESHOLDS,
    );
    expect(badge).toBe("CHANGE");
  });

  it("assigns STOP when CPA > 300 and show rate >= 70%", () => {
    const badge = classifyCampaign(
      { cpa: 340, showRate: 0.75, showRateLower: 0.69, attended: 150, spendInr: 51000 },
      DEFAULT_THRESHOLDS,
    );
    expect(badge).toBe("STOP");
  });

  it("assigns HOLD when neither SCALE, CHANGE, nor STOP applies", () => {
    const badge = classifyCampaign(
      { cpa: 180, showRate: 0.78, showRateLower: 0.73, attended: 300, spendInr: 54000 },
      DEFAULT_THRESHOLDS,
    );
    expect(badge).toBe("HOLD");
  });

  it("identifies the biggest percentage drop as the funnel bottleneck", () => {
    const summary = computeFunnelSummary([
      makeFunnel({ identified: 1000, registered: 800, confirmed: 500, attended: 425, spend_inr: 50000 }),
    ]);
    expect(summary.bottleneck?.fromLabel).toBe("Registered");
    expect(summary.bottleneck?.toLabel).toBe("Confirmed");
    expect(summary.bottleneck?.dropCount).toBe(300);
    expect(summary.bottleneck?.dropRate).toBeCloseTo(0.375, 4);
  });
});

const realFunnels = [
  ["Campus Ambassadors",600,520,480,390,42000,18],
  ["Paid Social",960,680,580,340,93000,117],
  ["Creator Partners",490,350,290,175,59000,43],
  ["College Partnerships",500,450,420,385,31000,16],
  ["Student Referrals",410,350,320,275,19000,14],
  ["Organic Search",290,250,225,195,14000,11],
  ["Community Groups",250,200,185,165,16000,10],
].map(([name,identified,registered,confirmed,attended,spend,optedOut]) => makeFunnel({
  campaign_name: String(name), identified: Number(identified), registered: Number(registered),
  confirmed: Number(confirmed), attended: Number(attended), spend_inr: Number(spend), opted_out: Number(optedOut),
}));
const realAssumptions: AssumptionRow[] = [
  { id: "walk", key: "walk_ins", label: "Walk-ins", type: "data", low: 125, base: 125, high: 125 },
  { id: "projection", key: "projected_visitors", label: "Projected visitors", type: "projection", low: 2050, base: 2290, high: 2640 },
];

describe("Supplied attendee data rules", () => {
  it("keeps registrant attendance at 1,925 in the funnel", () => {
    expect(computeFunnelSummary(realFunnels).attended).toBe(1925);
  });
  it("adds the 125 recorded walk-ins to show 2,050 Visitors", () => {
    const result = computeVisitorOutcomes(computeFunnelSummary(realFunnels), realAssumptions);
    expect(result.walkIns).toBe(125);
    expect(result.actual).toBe(2050);
  });
  it("uses current actual 2,050 as the no-improvement low scenario", () => {
    expect(computeVisitorOutcomes(computeFunnelSummary(realFunnels), realAssumptions).projection?.low).toBe(2050);
    expect(computeVisitorOutcomes({ attended: 1926 }, realAssumptions).projection?.low).toBe(2051);
  });
  it("preserves the supplied base model estimate of 2,290", () => {
    expect(computeVisitorOutcomes(computeFunnelSummary(realFunnels), realAssumptions).projection?.base).toBe(2290);
  });
  it("preserves the supplied high model estimate of 2,640", () => {
    expect(computeVisitorOutcomes(computeFunnelSummary(realFunnels), realAssumptions).projection?.high).toBe(2640);
  });
});