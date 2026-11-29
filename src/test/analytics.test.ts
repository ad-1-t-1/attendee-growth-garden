import { describe, expect, it } from "vitest";
import {
  DEFAULT_THRESHOLDS,
  classifyCampaign,
  computeCampaignMetrics,
  computeFunnelSummary,
  wilsonInterval,
  type FunnelRow,
} from "@/lib/analytics";

function makeFunnel(overrides: Partial<FunnelRow>): FunnelRow {
  return {
    id: "f-1",
    campaign_name: "Test Campaign",
    identified: 500,
    registered: 400,
    confirmed: 300,
    attended: 250,
    spend_inr: 20000,
    updated_at: "2025-10-09T00:00:00Z",
    ...overrides,
  };
}

describe("Growth Center analytics rules", () => {
  it("computes 95% Wilson interval accurately", () => {
    const res = wilsonInterval(540, 620);
    expect(res).not.toBeNull();
    expect(res!.rate).toBeCloseTo(540 / 620, 4);
    expect(res!.lower).toBeCloseTo(0.8423, 3);
    expect(res!.upper).toBeCloseTo(0.8951, 3);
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