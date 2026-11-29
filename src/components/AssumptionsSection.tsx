import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { GROWTH_QUERY_KEY } from "@/lib/growth-queries";
import type { AssumptionRow } from "@/lib/analytics";

export function AssumptionsSection({ assumptions }: { assumptions: AssumptionRow[] }) {
  const queryClient = useQueryClient();
  const [drafts, setDrafts] = useState<Record<string, { low: string; base: string; high: string }>>(
    () =>
      Object.fromEntries(
        assumptions.map((a) => [a.id, { low: String(a.low), base: String(a.base), high: String(a.high) }]),
      ),
  );
  const [savingId, setSavingId] = useState<string | null>(null);

  async function handleSave(a: AssumptionRow) {
    const d = drafts[a.id];
    if (!d) return;
    const low = Number(d.low);
    const base = Number(d.base);
    const high = Number(d.high);
    if (![low, base, high].every((n) => Number.isFinite(n) && n >= 0)) {
      toast.error("Assumption values must be non-negative numbers.");
      return;
    }

    setSavingId(a.id);
    try {
      const { error } = await supabase
        .from("assumptions")
        .update({ low, base, high })
        .eq("id", a.id);
      if (error) throw error;
      await queryClient.invalidateQueries({ queryKey: GROWTH_QUERY_KEY });
      toast.success(`Updated "${a.label}"`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save assumption");
    } finally {
      setSavingId(null);
    }
  }

  const inputCls =
    "h-7 w-20 rounded border border-input bg-background px-1.5 text-right font-mono text-xs text-foreground tnum focus:outline-none focus:ring-1 focus:ring-ring";

  return (
    <section className="space-y-2.5">
      <div>
        <h2 className="text-sm font-semibold text-foreground">Assumptions & Decision Thresholds</h2>
        <p className="text-xs text-muted-foreground">
          Edit projected visitors (Low/Base/High) and the Base cutoffs used for SCALE / CHANGE / STOP / HOLD badges.
        </p>
      </div>

      <div className="overflow-x-auto rounded-md border border-border bg-card">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-border bg-muted/50 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="px-2.5 py-2">Label</th>
              <th className="px-2.5 py-2">Type</th>
              <th className="px-2.5 py-2 text-right">Low</th>
              <th className="px-2.5 py-2 text-right">Base (Active)</th>
              <th className="px-2.5 py-2 text-right">High</th>
              <th className="px-2.5 py-2 text-right">Save</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {assumptions.map((a) => {
              const d = drafts[a.id] ?? { low: String(a.low), base: String(a.base), high: String(a.high) };
              return (
                <tr key={a.id} className="hover:bg-muted/30">
                  <td className="px-2.5 py-2 font-medium text-foreground">
                    {a.label}
                    <span className="ml-2 font-mono text-[10px] text-muted-foreground">{a.key}</span>
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2 font-mono text-[10px] uppercase text-tag-assumption">
                    {a.type}
                  </td>
                  {(["low", "base", "high"] as const).map((field) => (
                    <td key={field} className="px-2.5 py-2 text-right">
                      <input
                        type="number"
                        min={0}
                        step="any"
                        className={inputCls}
                        value={d[field]}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [a.id]: { ...d, [field]: e.target.value },
                          }))
                        }
                      />
                    </td>
                  ))}
                  <td className="px-2.5 py-2 text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 px-2 text-xs"
                      onClick={() => handleSave(a)}
                      disabled={savingId === a.id}
                    >
                      <Check className="mr-1 h-3 w-3" />
                      Save
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}