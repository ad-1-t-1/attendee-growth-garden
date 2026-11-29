import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Check, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { GROWTH_QUERY_KEY } from "@/lib/growth-queries";
import type { CampaignRow, TaskRow } from "@/lib/analytics";

interface TasksSectionProps {
  tasks: TaskRow[];
  campaigns: CampaignRow[];
}

interface TaskFormState {
  title: string;
  campaign: string;
  owner: string;
  due_date: string;
  status: string;
}

const EMPTY_TASK: TaskFormState = {
  title: "",
  campaign: "",
  owner: "",
  due_date: "",
  status: "todo",
};

const STATUS_OPTIONS = ["todo", "in_progress", "done", "blocked"] as const;

export function TasksSection({ tasks, campaigns }: TasksSectionProps) {
  const queryClient = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [newTask, setNewTask] = useState<TaskFormState>(EMPTY_TASK);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTask, setEditTask] = useState<TaskFormState>(EMPTY_TASK);
  const [busy, setBusy] = useState(false);

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: GROWTH_QUERY_KEY });
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newTask.title.trim()) {
      toast.error("Task title is required.");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.from("tasks").insert({
        title: newTask.title.trim(),
        campaign: newTask.campaign.trim(),
        owner: newTask.owner.trim(),
        due_date: newTask.due_date || null,
        status: newTask.status,
      });
      if (error) throw error;
      setNewTask(EMPTY_TASK);
      setAdding(false);
      await refresh();
      toast.success("Task created");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add task");
    } finally {
      setBusy(false);
    }
  }

  function startEdit(t: TaskRow) {
    setEditingId(t.id);
    setEditTask({
      title: t.title,
      campaign: t.campaign,
      owner: t.owner,
      due_date: t.due_date ?? "",
      status: t.status,
    });
  }

  async function handleSaveEdit(id: string) {
    if (!editTask.title.trim()) {
      toast.error("Task title is required.");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase
        .from("tasks")
        .update({
          title: editTask.title.trim(),
          campaign: editTask.campaign.trim(),
          owner: editTask.owner.trim(),
          due_date: editTask.due_date || null,
          status: editTask.status,
        })
        .eq("id", id);
      if (error) throw error;
      setEditingId(null);
      await refresh();
      toast.success("Task updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update task");
    } finally {
      setBusy(false);
    }
  }

  async function handleStatusChange(id: string, status: string) {
    try {
      const { error } = await supabase.from("tasks").update({ status }).eq("id", id);
      if (error) throw error;
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update status");
    }
  }

  async function handleDelete(t: TaskRow) {
    if (!window.confirm(`Delete task "${t.title}"?`)) return;
    setBusy(true);
    try {
      const { error } = await supabase.from("tasks").delete().eq("id", t.id);
      if (error) throw error;
      await refresh();
      toast.success("Task deleted");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete task");
    } finally {
      setBusy(false);
    }
  }

  const inputCls =
    "h-7 w-full rounded border border-input bg-background px-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring";

  return (
    <section className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Growth Tasks</h2>
          <p className="text-xs text-muted-foreground">Track action items by campaign, owner, due date, and status.</p>
        </div>
        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setAdding((v) => !v)}>
          <Plus className="mr-1 h-3.5 w-3.5" />
          {adding ? "Cancel" : "Add Task"}
        </Button>
      </div>

      {adding && (
        <form onSubmit={handleCreate} className="grid grid-cols-1 gap-2 rounded-md border border-border bg-card p-3 sm:grid-cols-6">
          <div className="sm:col-span-2">
            <label className="text-[10px] font-semibold uppercase text-muted-foreground">Title</label>
            <input className={inputCls} value={newTask.title} onChange={(e) => setNewTask({ ...newTask, title: e.target.value })} placeholder="Action item..." required />
          </div>
          <div>
            <label className="text-[10px] font-semibold uppercase text-muted-foreground">Campaign</label>
            <select className={inputCls} value={newTask.campaign} onChange={(e) => setNewTask({ ...newTask, campaign: e.target.value })}>
              <option value="">General</option>
              {campaigns.map((c) => (
                <option key={c.id} value={c.name}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[10px] font-semibold uppercase text-muted-foreground">Owner</label>
            <input className={inputCls} value={newTask.owner} onChange={(e) => setNewTask({ ...newTask, owner: e.target.value })} placeholder="Owner" />
          </div>
          <div>
            <label className="text-[10px] font-semibold uppercase text-muted-foreground">Due Date</label>
            <input type="date" className={inputCls} value={newTask.due_date} onChange={(e) => setNewTask({ ...newTask, due_date: e.target.value })} />
          </div>
          <div className="flex items-end gap-1.5">
            <select className={inputCls} value={newTask.status} onChange={(e) => setNewTask({ ...newTask, status: e.target.value })}>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <Button type="submit" size="sm" className="h-7 shrink-0 text-xs" disabled={busy}>
              Add
            </Button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto rounded-md border border-border bg-card">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-border bg-muted/50 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="px-2.5 py-2">Task</th>
              <th className="px-2.5 py-2">Campaign</th>
              <th className="px-2.5 py-2">Owner</th>
              <th className="px-2.5 py-2">Due Date</th>
              <th className="px-2.5 py-2">Status</th>
              <th className="px-2.5 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {tasks.map((t) => {
              const isEditing = editingId === t.id;
              return (
                <tr key={t.id} className="hover:bg-muted/30">
                  <td className="px-2.5 py-2 font-medium text-foreground">
                    {isEditing ? (
                      <input className={inputCls} value={editTask.title} onChange={(e) => setEditTask({ ...editTask, title: e.target.value })} />
                    ) : (
                      t.title
                    )}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2 text-muted-foreground">
                    {isEditing ? (
                      <select className={inputCls} value={editTask.campaign} onChange={(e) => setEditTask({ ...editTask, campaign: e.target.value })}>
                        <option value="">General</option>
                        {campaigns.map((c) => (
                          <option key={c.id} value={c.name}>{c.name}</option>
                        ))}
                      </select>
                    ) : (
                      t.campaign || "General"
                    )}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2 text-foreground">
                    {isEditing ? (
                      <input className={inputCls} value={editTask.owner} onChange={(e) => setEditTask({ ...editTask, owner: e.target.value })} />
                    ) : (
                      t.owner || "—"
                    )}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2 font-mono text-[11px] text-muted-foreground">
                    {isEditing ? (
                      <input type="date" className={inputCls} value={editTask.due_date} onChange={(e) => setEditTask({ ...editTask, due_date: e.target.value })} />
                    ) : (
                      t.due_date ?? "—"
                    )}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2">
                    <select
                      className="h-6 rounded border border-input bg-background px-1.5 font-mono text-[11px] text-foreground"
                      value={isEditing ? editTask.status : t.status}
                      onChange={(e) =>
                        isEditing
                          ? setEditTask({ ...editTask, status: e.target.value })
                          : handleStatusChange(t.id, e.target.value)
                      }
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2 text-right">
                    {isEditing ? (
                      <div className="inline-flex items-center gap-1">
                        <Button size="icon" variant="ghost" className="h-6 w-6 text-status-scale" onClick={() => handleSaveEdit(t.id)} disabled={busy} aria-label="Save task">
                          <Check className="h-3.5 w-3.5" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-6 w-6 text-muted-foreground" onClick={() => setEditingId(null)} aria-label="Cancel task edit">
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1">
                        <Button size="icon" variant="ghost" className="h-6 w-6 text-muted-foreground hover:text-foreground" onClick={() => startEdit(t)} aria-label={`Edit task ${t.title}`}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-6 w-6 text-muted-foreground hover:text-destructive" onClick={() => handleDelete(t)} disabled={busy} aria-label={`Delete task ${t.title}`}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
            {tasks.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-muted-foreground">
                  No tasks yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}