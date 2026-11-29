import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Check, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { GROWTH_QUERY_KEY } from "@/lib/growth-queries";
import { formatInr, formatInt, type CampaignRow, type FunnelRow } from "@/lib/analytics";

interface CampaignsSectionProps {
  campaigns: CampaignRow[];
  funnels: FunnelRow[];
}

interface CampaignFormState {
  name: string;
  channel: string;
  status: string;
  identified: string;
  registered: string;
  confirmed: string;
  attended: string;
  opted_out: string;
  spend_inr: string;
}

const EMPTY_FORM: CampaignFormState = {
  name: "",
  channel: "Paid Social",
  status: "active",
  identified: "0",
  registered: "0",
  confirmed: "0",
  attended: "0",
  opted_out: "0",
  spend_inr: "0",
};

function parseNonNeg(raw: string, label: string): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) throw new Error(`${label} must be a non-negative number.`);
  return Math.round(n);
}

export function CampaignsSection({ campaigns, funnels }: CampaignsSectionProps) {
  const queryClient = useQueryClient();
  const funnelByName = new Map(funnels.map((f) => [f.campaign_name, f]));

  const [adding, setAdding] = useState(false);
  const [newForm, setNewForm] = useState<CampaignFormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<CampaignFormState>(EMPTY_FORM);
  const [busy, setBusy] = useState(false);

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: GROWTH_QUERY_KEY });
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const name = newForm.name.trim();
    if (!name) {
      toast.error("Campaign name is required.");
      return;
    }

    setBusy(true);
    try {
      const identified = parseNonNeg(newForm.identified, "Identified");
      const registered = parseNonNeg(newForm.registered, "Registered");
      const confirmed = parseNonNeg(newForm.confirmed, "Confirmed");
      const attended = parseNonNeg(newForm.attended, "Attended");
      const opted_out = parseNonNeg(newForm.opted_out, "Opted out");
      const spend_inr = parseNonNeg(newForm.spend_inr, "Spend (INR)");

      const { error: cErr } = await supabase
        .from("campaigns")
        .insert({ name, channel: newForm.channel.trim() || "Other", status: newForm.status });
      if (cErr) throw cErr;

      const { error: fErr } = await supabase.from("campaign_funnel").insert({
        campaign_name: name,
        identified,
        registered,
        confirmed,
        attended,
        opted_out,
        spend_inr,
      });
      if (fErr) throw fErr;

      setNewForm(EMPTY_FORM);
      setAdding(false);
      await refresh();
      toast.success(`Added campaign "${name}"`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create campaign");
    } finally {
      setBusy(false);
    }
  }

  function startEdit(c: CampaignRow) {
    const f = funnelByName.get(c.name);
    setEditingId(c.id);
    setEditForm({
      name: c.name,
      channel: c.channel,
      status: c.status,
      identified: String(f?.identified ?? 0),
      registered: String(f?.registered ?? 0),
      confirmed: String(f?.confirmed ?? 0),
      attended: String(f?.attended ?? 0),
      opted_out: String(f?.opted_out ?? 0),
      spend_inr: String(f?.spend_inr ?? 0),
    });
  }

  async function handleSaveEdit(c: CampaignRow) {
    const name = editForm.name.trim();
    if (!name) {
      toast.error("Campaign name is required.");
      return;
    }

    setBusy(true);
    try {
      const identified = parseNonNeg(editForm.identified, "Identified");
      const registered = parseNonNeg(editForm.registered, "Registered");
      const confirmed = parseNonNeg(editForm.confirmed, "Confirmed");
      const attended = parseNonNeg(editForm.attended, "Attended");
      const opted_out = parseNonNeg(editForm.opted_out, "Opted out");
      const spend_inr = parseNonNeg(editForm.spend_inr, "Spend (INR)");

      const { error: cErr } = await supabase
        .from("campaigns")
        .update({ name, channel: editForm.channel.trim() || "Other", status: editForm.status })
        .eq("id", c.id);
      if (cErr) throw cErr;

      const { error: fErr } = await supabase.from("campaign_funnel").upsert(
        {
          campaign_name: name,
          identified,
          registered,
          confirmed,
          attended,
          opted_out,
          spend_inr,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "campaign_name" },
      );
      if (fErr) throw fErr;

      setEditingId(null);
      await refresh();
      toast.success(`Saved "${name}"`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save campaign");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(c: CampaignRow) {
    if (!window.confirm(`Delete campaign "${c.name}" and its funnel data?`)) return;
    setBusy(true);
    try {
      const { error } = await supabase.from("campaigns").delete().eq("id", c.id);
      if (error) throw error;
      await refresh();
      toast.success(`Deleted "${c.name}"`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete campaign");
    } finally {
      setBusy(false);
    }
  }

  const inputCls =
    "h-7 w-full rounded border border-input bg-background px-1.5 text-xs text-foreground tnum focus:outline-none focus:ring-1 focus:ring-ring";

  return (
    <section className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Campaigns & Funnel Numbers</h2>
          <p className="text-xs text-muted-foreground">
            Edits persist to the database and recalculate dashboard metrics immediately.
          </p>
        </div>
        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setAdding((v) => !v)}>
          <Plus className="mr-1 h-3.5 w-3.5" />
          {adding ? "Cancel" : "Add Campaign"}
        </Button>
      </div>

      {adding && (
        <form onSubmit={handleCreate} className="grid grid-cols-2 gap-2 rounded-md border border-border bg-card p-3 sm:grid-cols-4 lg:grid-cols-9">
          <div className="col-span-2">
            <label className="text-[10px] font-semibold uppercase text-muted-foreground">Campaign</label>
            <input className={inputCls} value={newForm.name} onChange={(e) => setNewForm({ ...newForm, name: e.target.value })} placeholder="e.g. Hostel Posters" required />
          </div>
          <div>
            <label className="text-[10px] font-semibold uppercase text-muted-foreground">Channel</label>
            <input className={inputCls} value={newForm.channel} onChange={(e) => setNewForm({ ...newForm, channel: e.target.value })} />
          </div>
          <div>
            <label className="text-[10px] font-semibold uppercase text-muted-foreground">Identified</label>
            <input type="number" min={0} className={inputCls} value={newForm.identified} onChange={(e) => setNewForm({ ...newForm, identified: e.target.value })} />
          </div>
          <div>
            <label className="text-[10px] font-semibold uppercase text-muted-foreground">Registered</label>
            <input type="number" min={0} className={inputCls} value={newForm.registered} onChange={(e) => setNewForm({ ...newForm, registered: e.target.value })} />
          </div>
          <div>
            <label className="text-[10px] font-semibold uppercase text-muted-foreground">Confirmed</label>
            <input type="number" min={0} className={inputCls} value={newForm.confirmed} onChange={(e) => setNewForm({ ...newForm, confirmed: e.target.value })} />
          </div>
          <div>
            <label className="text-[10px] font-semibold uppercase text-muted-foreground">Attended</label>
            <input type="number" min={0} className={inputCls} value={newForm.attended} onChange={(e) => setNewForm({ ...newForm, attended: e.target.value })} />
          </div>
          <div>
            <label className="text-[10px] font-semibold uppercase text-muted-foreground">Spend (INR)</label>
            <input type="number" min={0} className={inputCls} value={newForm.spend_inr} onChange={(e) => setNewForm({ ...newForm, spend_inr: e.target.value })} />
          </div>
          <div>
            <label className="text-[10px] font-semibold uppercase text-muted-foreground">Opted Out</label>
            <input aria-label="Opted out" type="number" min={0} className={inputCls} value={newForm.opted_out} onChange={(e) => setNewForm({ ...newForm, opted_out: e.target.value })} />
          </div>
          <div className="flex items-end">
            <Button type="submit" size="sm" className="h-7 w-full text-xs" disabled={busy}>
              Save
            </Button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto rounded-md border border-border bg-card">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-border bg-muted/50 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="px-2.5 py-2">Campaign</th>
              <th className="px-2.5 py-2">Channel</th>
              <th className="px-2.5 py-2">Status</th>
              <th className="px-2.5 py-2 text-right">Identified</th>
              <th className="px-2.5 py-2 text-right">Registered</th>
              <th className="px-2.5 py-2 text-right">Confirmed</th>
              <th className="px-2.5 py-2 text-right">Attended</th>
              <th className="px-2.5 py-2 text-right">Opted Out</th>
              <th className="px-2.5 py-2 text-right">Spend (INR)</th>
              <th className="px-2.5 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {campaigns.map((c) => {
              const f = funnelByName.get(c.name);
              const isEditing = editingId === c.id;
              return (
                <tr key={c.id} className="hover:bg-muted/30">
                  <td className="px-2.5 py-2 font-medium text-foreground">
                    {isEditing ? (
                      <input className={inputCls} value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
                    ) : (
                      c.name
                    )}
                  </td>
                  <td className="px-2.5 py-2 text-muted-foreground">
                    {isEditing ? (
                      <input className={inputCls} value={editForm.channel} onChange={(e) => setEditForm({ ...editForm, channel: e.target.value })} />
                    ) : (
                      c.channel || "—"
                    )}
                  </td>
                  <td className="px-2.5 py-2">
                    {isEditing ? (
                      <select className={inputCls} value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}>
                        <option value="">—</option>
                        <option value="active">active</option>
                        <option value="paused">paused</option>
                        <option value="completed">completed</option>
                      </select>
                    ) : (
                      <span className="font-mono text-[11px] uppercase text-muted-foreground">{c.status || "—"}</span>
                    )}
                  </td>
                  {(["identified", "registered", "confirmed", "attended", "opted_out"] as const).map((field) => (
                    <td key={field} className="px-2.5 py-2 text-right tnum">
                      {isEditing ? (
                        <input aria-label={field} type="number" min={0} className={`${inputCls} w-20 text-right`} value={editForm[field]} onChange={(e) => setEditForm({ ...editForm, [field]: e.target.value })} />
                      ) : (
                        formatInt(f?.[field] ?? 0)
                      )}
                    </td>
                  ))}
                  <td className="px-2.5 py-2 text-right tnum">
                    {isEditing ? (
                      <input type="number" min={0} className={`${inputCls} w-24 text-right`} value={editForm.spend_inr} onChange={(e) => setEditForm({ ...editForm, spend_inr: e.target.value })} />
                    ) : (
                      formatInr(Number(f?.spend_inr ?? 0))
                    )}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2 text-right">
                    {isEditing ? (
                      <div className="inline-flex items-center gap-1">
                        <Button size="icon" variant="ghost" className="h-6 w-6 text-status-scale" onClick={() => handleSaveEdit(c)} disabled={busy} aria-label="Save campaign">
                          <Check className="h-3.5 w-3.5" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-6 w-6 text-muted-foreground" onClick={() => setEditingId(null)} aria-label="Cancel edit">
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1">
                        <Button size="icon" variant="ghost" className="h-6 w-6 text-muted-foreground hover:text-foreground" onClick={() => startEdit(c)} aria-label={`Edit ${c.name}`}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-6 w-6 text-muted-foreground hover:text-destructive" onClick={() => handleDelete(c)} disabled={busy} aria-label={`Delete ${c.name}`}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
            {campaigns.length === 0 && (
              <tr>
                <td colSpan={10} className="px-3 py-6 text-center text-muted-foreground">
                  No campaigns yet. Click "Add Campaign" to create one.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}