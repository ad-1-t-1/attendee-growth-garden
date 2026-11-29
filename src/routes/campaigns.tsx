import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { growthDatasetQueryOptions } from "@/lib/growth-queries";
import { CampaignsSection } from "@/components/CampaignsSection";
import { TasksSection } from "@/components/TasksSection";
import { AssumptionsSection } from "@/components/AssumptionsSection";
import { computeFunnelSummary, computeVisitorOutcomes } from "@/lib/analytics";

export const Route = createFileRoute("/campaigns")({
  loader: ({ context }) => context.queryClient.ensureQueryData(growthDatasetQueryOptions()),
  head: () => ({
    meta: [
      { title: "Campaigns & Tasks — Growth Center | CampusFest 2025" },
      {
        name: "description",
        content: "Manage CampusFest 2025 campaigns, funnel numbers, growth tasks, and decision thresholds.",
      },
      { property: "og:title", content: "Campaigns & Tasks — Growth Center" },
      {
        property: "og:description",
        content: "Add, edit, or delete campaigns, funnel metrics, tasks, and assumptions.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CampaignsPage,
});

function CampaignsPage() {
  const { data } = useSuspenseQuery(growthDatasetQueryOptions());

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-3">
        <h1 className="text-lg font-semibold tracking-tight text-foreground">Campaigns & Tasks</h1>
        <p className="text-xs text-muted-foreground">
          All changes save directly to the database and update the Dashboard immediately.
        </p>
      </div>

      <CampaignsSection campaigns={data.campaigns} funnels={data.funnels} />
      <TasksSection tasks={data.tasks} campaigns={data.campaigns} />
      <AssumptionsSection assumptions={data.assumptions} actualVisitors={computeVisitorOutcomes(computeFunnelSummary(data.funnels), data.assumptions).actual} />
    </div>
  );
}