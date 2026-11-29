import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type {
  AssumptionRow,
  CampaignRow,
  DailyMetricRow,
  FunnelRow,
  TargetRow,
  TaskRow,
} from "./analytics";

export interface GrowthDataset {
  campaigns: CampaignRow[];
  funnels: FunnelRow[];
  dailyMetrics: DailyMetricRow[];
  targets: TargetRow[];
  tasks: TaskRow[];
  assumptions: AssumptionRow[];
}

export const GROWTH_QUERY_KEY = ["growth-center-data"] as const;

export async function fetchGrowthDataset(): Promise<GrowthDataset> {
  const [campaignsRes, funnelsRes, dailyRes, targetsRes, tasksRes, assumptionsRes] =
    await Promise.all([
      supabase.from("campaigns").select("*").order("created_at", { ascending: true }),
      supabase.from("campaign_funnel").select("*").order("campaign_name", { ascending: true }),
      supabase.from("daily_metrics").select("*").order("date", { ascending: true }),
      supabase.from("targets").select("*").order("version", { ascending: true }),
      supabase.from("tasks").select("*").order("created_at", { ascending: false }),
      supabase.from("assumptions").select("*").order("type", { ascending: true }),
    ]);

  if (campaignsRes.error) throw campaignsRes.error;
  if (funnelsRes.error) throw funnelsRes.error;
  if (dailyRes.error) throw dailyRes.error;
  if (targetsRes.error) throw targetsRes.error;
  if (tasksRes.error) throw tasksRes.error;
  if (assumptionsRes.error) throw assumptionsRes.error;

  return {
    campaigns: campaignsRes.data ?? [],
    funnels: funnelsRes.data ?? [],
    dailyMetrics: dailyRes.data ?? [],
    targets: targetsRes.data ?? [],
    tasks: tasksRes.data ?? [],
    assumptions: assumptionsRes.data ?? [],
  };
}

export const growthDatasetQueryOptions = () =>
  queryOptions({
    queryKey: GROWTH_QUERY_KEY,
    queryFn: fetchGrowthDataset,
    staleTime: 10_000,
  });