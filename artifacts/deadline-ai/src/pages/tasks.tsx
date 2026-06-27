import { useState, useMemo } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import {
  useListTasks,
  useCreateTask,
  useUpdateTask,
  useDeleteTask,
  useGetTaskSummary,
  getListTasksQueryKey,
  getGetTaskSummaryQueryKey,
  type Task,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { format, isToday } from "date-fns";
import {
  Plus, Search, Trash2, CheckCircle2, Circle, Clock,
  AlertTriangle, X, Loader2, Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { Form, FormField, FormItem, FormLabel, FormControl } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";

/* ─── Priority config ───────────────────────────────────────────── */
type Priority = "low" | "medium" | "high" | "critical";

const PRIORITY_ORDER: Record<Priority, number> = {
  critical: 0, high: 1, medium: 2, low: 3,
};

const PRIORITY_BADGE: Record<Priority, { label: string; bg: string; text: string }> = {
  critical: { label: "Critical", bg: "bg-destructive/10", text: "text-destructive" },
  high:     { label: "High",     bg: "bg-warning/10",     text: "text-warning" },
  medium:   { label: "Medium",   bg: "bg-primary/10",     text: "text-primary" },
  low:      { label: "Low",      bg: "bg-[hsl(225,45%,52%)]/10", text: "text-[hsl(225,45%,52%)]" },
};

const PRIORITY_DOT: Record<Priority, string> = {
  critical: "bg-destructive/75",
  high:     "bg-warning/75",
  medium:   "bg-primary/50",
  low:      "bg-[hsl(225,45%,52%)]",
};

/* ─── Derived AI scores ─────────────────────────────────────────── */
function aiPriorityScore(task: Task): number {
  const base: Record<Priority, number> = { critical: 40, high: 30, medium: 20, low: 10 };
  let score = base[task.priority as Priority] ?? 20;

  if (task.deadline) {
    const hoursLeft = (new Date(task.deadline).getTime() - Date.now()) / 3_600_000;
    score += hoursLeft < 0 ? 40 : hoursLeft < 24 ? 35 : hoursLeft < 72 ? 24 : hoursLeft < 168 ? 14 : 4;
  } else {
    score += 10;
  }

  if (task.estimatedHours) score += Math.min(task.estimatedHours * 1.5, 15);
  return Math.min(100, Math.max(0, Math.round(score)));
}

function completionProbability(task: Task): number {
  if (task.completed) return 100;
  let p = 82;
  if (task.deadline) {
    const hoursLeft = (new Date(task.deadline).getTime() - Date.now()) / 3_600_000;
    if (hoursLeft < 0) p -= 38;
    else if (hoursLeft < 24) p -= 14;
    else if (hoursLeft < 72) p -= 5;
  }
  if (task.priority === "critical") p += 6;
  if (task.priority === "high")     p += 3;
  return Math.min(100, Math.max(5, p));
}

function scoreColor(score: number): string {
  return score >= 80 ? "text-destructive" : score >= 60 ? "text-warning" : "text-success";
}
function probColor(p: number): string {
  return p >= 70 ? "text-success" : p >= 45 ? "text-warning" : "text-destructive";
}

/* ─── AI Briefing derivation ─────────────────────────────────────── */
function deriveAiBriefing(tasks: Task[]) {
  const active   = tasks.filter(t => !t.completed);
  const overdue  = active.filter(t => t.deadline && new Date(t.deadline) < new Date());
  const dueToday = active.filter(t => t.deadline && isToday(new Date(t.deadline)));
  const totalH   = active.reduce((s, t) => s + (t.estimatedHours ?? 0), 0);
  const hours    = Math.floor(totalH);
  const mins     = Math.round((totalH - hours) * 60);
  const workload = totalH > 0 ? `${hours}h${mins > 0 ? ` ${mins}m` : ""}` : "—";

  const riskTask = overdue[0]
    ?? active.find(t => t.priority === "critical")
    ?? active.find(t => t.priority === "high")
    ?? active[0];

  const recommendation = (() => {
    if (overdue.length > 0 && riskTask)
      return `Address "${riskTask.title}" immediately — it is past its deadline. Prioritise recovery over new work until your backlog clears.`;
    if (active.find(t => t.priority === "critical"))
      return `Start with "${riskTask?.title}" — your highest-priority task. Protecting focused time now maximises your completion rate.`;
    if (dueToday.length > 0)
      return `Complete the ${dueToday.length} task${dueToday.length > 1 ? "s" : ""} due today before taking on new work. Time-sensitive first.`;
    if (active.length > 0)
      return "Your workload is manageable. Work in priority order to maintain a healthy completion rate.";
    return "No active tasks. Great time to plan ahead.";
  })();

  return {
    activeCount: active.length,
    dueTodayCount: dueToday.length,
    workload,
    riskTaskName: riskTask?.title ?? "—",
    recommendation,
  };
}

/* ─── Segmented Control ──────────────────────────────────────────── */
interface SegOption { label: string; value: string }
function SegmentedControl({
  value, onChange, options,
}: { value: string; onChange: (v: string) => void; options: SegOption[] }) {
  return (
    <div className="inline-flex items-center bg-foreground/[0.05] rounded-lg p-[3px] gap-px">
      {options.map(o => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`px-3 py-[5px] rounded-[6px] text-[12px] font-semibold transition-all duration-150 whitespace-nowrap ${
            value === o.value
              ? "bg-card text-foreground shadow-sm shadow-black/[0.07]"
              : "text-muted-foreground/55 hover:text-foreground/70"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ─── Task Form Dialog ───────────────────────────────────────────── */
interface TaskFormValues {
  title: string; description: string; priority: Priority;
  deadline: string; estimatedHours: string; category: string;
}

function TaskDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const createTask = useCreateTask();
  const { toast } = useToast();
  const form = useForm<TaskFormValues>({
    defaultValues: { title: "", description: "", priority: "medium", deadline: "", estimatedHours: "", category: "" },
  });

  async function onSubmit(v: TaskFormValues) {
    await createTask.mutateAsync(
      { data: { title: v.title, description: v.description || undefined, priority: v.priority,
        deadline: v.deadline || undefined, estimatedHours: v.estimatedHours ? parseFloat(v.estimatedHours) : undefined,
        category: v.category || undefined } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListTasksQueryKey() });
          qc.invalidateQueries({ queryKey: getGetTaskSummaryQueryKey() });
          toast({ title: "Task created" });
          form.reset();
          onClose();
        },
        onError: () => toast({ title: "Failed to create task", variant: "destructive" }),
      }
    );
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-card border-border text-foreground max-w-[420px] p-6 shadow-xl">
        <DialogHeader className="mb-5">
          <DialogTitle className="text-[15px] font-semibold tracking-tight">New task</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField control={form.control} name="title" rules={{ required: true }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground/60">Title</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="What needs to be done?" autoFocus
                      className="bg-background border-border h-10 text-[14px] placeholder:text-muted-foreground/35" />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField control={form.control} name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground/60">Description</FormLabel>
                  <FormControl>
                    <Textarea {...field} placeholder="Optional context..." rows={2}
                      className="bg-background border-border resize-none text-[14px] placeholder:text-muted-foreground/35" />
                  </FormControl>
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-3">
              <FormField control={form.control} name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground/60">Priority</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className="bg-background border-border h-10 text-[13px]"><SelectValue /></SelectTrigger>
                      <SelectContent className="bg-card border-border">
                        <SelectItem value="critical">Critical</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="low">Low</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
              <FormField control={form.control} name="estimatedHours"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground/60">Hours</FormLabel>
                    <FormControl>
                      <Input {...field} type="number" min="0" step="0.5" placeholder="2"
                        className="bg-background border-border h-10 text-[13px]" />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <FormField control={form.control} name="deadline"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground/60">Deadline</FormLabel>
                    <FormControl>
                      <Input {...field} type="datetime-local"
                        className="bg-background border-border h-10 text-[13px]" />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField control={form.control} name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground/60">Category</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Academic"
                        className="bg-background border-border h-10 text-[13px]" />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" size="sm" onClick={onClose}
                className="text-muted-foreground hover:text-foreground text-[12px]">Cancel</Button>
              <Button type="submit" size="sm" disabled={createTask.isPending}
                className="text-[12px] px-4 bg-foreground text-background hover:opacity-85">
                {createTask.isPending && <Loader2 className="h-3 w-3 animate-spin mr-1.5" />}
                Create task
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

/* ─── Task Card ──────────────────────────────────────────────────── */
function TaskCard({
  task, onToggle, onDelete,
}: {
  task: Task;
  onToggle: (id: number, completed: boolean) => void;
  onDelete: (id: number) => void;
}) {
  const isOverdue = !task.completed && !!task.deadline && new Date(task.deadline) < new Date();
  const score  = aiPriorityScore(task);
  const prob   = completionProbability(task);
  const badge  = PRIORITY_BADGE[task.priority as Priority] ?? PRIORITY_BADGE.medium;
  const dot    = PRIORITY_DOT[task.priority as Priority] ?? PRIORITY_DOT.medium;

  return (
    <div className={`group relative bg-card rounded-2xl border transition-all duration-200 px-6 py-5
      hover:shadow-md hover:-translate-y-[1px]
      ${task.completed
        ? "border-border opacity-55"
        : isOverdue
        ? "border-destructive/25 hover:border-destructive/40"
        : "border-border hover:border-foreground/18"
      }
    `}>
      <div className="flex items-start gap-4">

        {/* Checkbox */}
        <button
          onClick={() => onToggle(task.id, task.completed)}
          className="mt-[2px] flex-shrink-0 transition-colors duration-150"
        >
          {task.completed
            ? <CheckCircle2 className="h-5 w-5 text-success" />
            : <Circle className="h-5 w-5 text-foreground/20 hover:text-success/50" />
          }
        </button>

        {/* Content */}
        <div className="flex-1 min-w-0">

          {/* Title row */}
          <div className="flex items-start justify-between gap-4 mb-1">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className={`w-[3px] h-4 rounded-full flex-shrink-0 ${dot}`} />
              <h3 className={`text-[15px] font-semibold tracking-tight leading-snug ${
                task.completed ? "line-through text-muted-foreground/50" : "text-foreground"
              }`}>
                {task.title}
              </h3>
            </div>
            {/* Delete — hover only */}
            <button
              onClick={() => onDelete(task.id)}
              className="opacity-0 group-hover:opacity-100 text-muted-foreground/25 hover:text-destructive/60 transition-all duration-150 flex-shrink-0 mt-[2px]"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Description */}
          {task.description && (
            <p className="text-[13px] text-muted-foreground/60 ml-[18px] mb-3 leading-relaxed line-clamp-1">
              {task.description}
            </p>
          )}

          {/* Badges row */}
          <div className="flex flex-wrap items-center gap-2 ml-[18px] mb-3">
            <span className={`inline-flex items-center px-2.5 py-[3px] rounded-md text-[11px] font-semibold ${badge.bg} ${badge.text}`}>
              {badge.label}
            </span>
            {task.category && (
              <span className="inline-flex items-center px-2.5 py-[3px] rounded-md text-[11px] font-semibold bg-foreground/[0.05] text-foreground/55">
                {task.category}
              </span>
            )}
          </div>

          {/* Meta row */}
          <div className="flex flex-wrap items-center gap-4 ml-[18px] text-[11px] text-muted-foreground/50">
            {task.deadline && (
              <span className={`flex items-center gap-1 ${isOverdue ? "text-destructive/75" : ""}`}>
                {isOverdue ? <AlertTriangle className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                {isOverdue ? "Overdue · " : ""}{format(new Date(task.deadline), "MMM d, h:mm a")}
              </span>
            )}
            {task.estimatedHours != null && (
              <span>{task.estimatedHours}h est.</span>
            )}
            <span className={`font-semibold ${scoreColor(score)}`}>
              Score {score}
            </span>
            <span className={`font-semibold ${probColor(prob)}`}>
              {prob}% prob.
            </span>
          </div>

          {/* Probability bar */}
          {!task.completed && (
            <div className="ml-[18px] mt-2.5">
              <div className="h-[3px] rounded-full bg-foreground/[0.06] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${
                    prob >= 70 ? "bg-success/50" : prob >= 45 ? "bg-warning/50" : "bg-destructive/40"
                  }`}
                  style={{ width: `${prob}%` }}
                />
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

/* ─── AI Briefing Summary Card ───────────────────────────────────── */
function AiBriefingCard({ tasks }: { tasks: Task[] }) {
  const b = deriveAiBriefing(tasks);
  return (
    <div className="surface rounded-2xl px-7 py-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-primary/55" strokeWidth={1.75} />
          <span className="text-[11px] font-bold tracking-[0.14em] uppercase text-foreground/55">
            AI Briefing
          </span>
        </div>
        <span className="text-[10px] font-semibold tracking-widest uppercase text-muted-foreground/35">
          Gemini
        </span>
      </div>

      <div className="grid grid-cols-[1fr_auto] gap-8 items-start">
        {/* Left */}
        <div>
          <p className="text-[14px] text-foreground/80 mb-1 font-medium">
            You have <span className="font-semibold text-foreground">{b.activeCount}</span> active task{b.activeCount !== 1 ? "s" : ""}.
            {b.dueTodayCount > 0 && (
              <span className="text-muted-foreground/70">
                {" "}{b.dueTodayCount} should be completed today.
              </span>
            )}
          </p>
          <p className="text-[13px] text-muted-foreground/65 leading-relaxed mt-3 max-w-lg">
            <span className="font-semibold text-foreground/75">Recommendation:</span>{" "}
            {b.recommendation}
          </p>
        </div>

        {/* Right */}
        <div className="flex-shrink-0 grid grid-cols-2 gap-x-8 gap-y-3 text-right">
          {[
            { label: "Workload",     value: b.workload },
            { label: "Highest Risk", value: b.riskTaskName, small: true },
          ].map(m => (
            <div key={m.label} className="text-right">
              <p className="text-[10px] font-bold tracking-[0.12em] uppercase text-muted-foreground/40 mb-1">
                {m.label}
              </p>
              <p className={`font-semibold text-foreground/80 leading-tight ${m.small ? "text-[13px]" : "text-[15px]"}`}>
                {m.value}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   TASKS PAGE
   ═══════════════════════════════════════════════════════════════════ */
export default function Tasks() {
  const [search,         setSearch]         = useState("");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [statusFilter,   setStatusFilter]   = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sort,           setSort]           = useState("priority");
  const [dialogOpen,     setDialogOpen]     = useState(false);

  const qc         = useQueryClient();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const { toast }  = useToast();

  const queryParams: Record<string, unknown> = {};
  if (priorityFilter !== "all") queryParams.priority  = priorityFilter;
  if (statusFilter === "completed") queryParams.completed = true;
  if (statusFilter === "pending")   queryParams.completed = false;

  const { data: allTasks, isLoading } = useListTasks(
    queryParams as Parameters<typeof useListTasks>[0]
  );

  /* Dynamic category list */
  const categories = useMemo(() => {
    const cats = new Set<string>();
    (allTasks ?? []).forEach(t => { if (t.category) cats.add(t.category); });
    return Array.from(cats).sort();
  }, [allTasks]);

  /* Filter + sort */
  const filtered = useMemo(() => {
    let list = (allTasks ?? []).filter(t =>
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      (t.description ?? "").toLowerCase().includes(search.toLowerCase()) ||
      (t.category ?? "").toLowerCase().includes(search.toLowerCase())
    );
    if (categoryFilter !== "all") list = list.filter(t => t.category === categoryFilter);

    if (sort === "priority") {
      list = [...list].sort((a, b) =>
        (PRIORITY_ORDER[a.priority as Priority] ?? 4) - (PRIORITY_ORDER[b.priority as Priority] ?? 4)
      );
    } else if (sort === "deadline") {
      list = [...list].sort((a, b) => {
        if (!a.deadline && !b.deadline) return 0;
        if (!a.deadline) return 1;
        if (!b.deadline) return -1;
        return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
      });
    } else if (sort === "score") {
      list = [...list].sort((a, b) => aiPriorityScore(b) - aiPriorityScore(a));
    }
    return list;
  }, [allTasks, search, categoryFilter, sort]);

  async function toggleComplete(id: number, completed: boolean) {
    await updateTask.mutateAsync({ id, data: { completed: !completed } }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListTasksQueryKey() });
        qc.invalidateQueries({ queryKey: getGetTaskSummaryQueryKey() });
      },
    });
  }

  async function handleDelete(id: number) {
    await deleteTask.mutateAsync({ id }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListTasksQueryKey() });
        qc.invalidateQueries({ queryKey: getGetTaskSummaryQueryKey() });
        toast({ title: "Task deleted" });
      },
    });
  }

  return (
    <AppLayout>
      <div className="space-y-5">

        {/* ── HEADER ──────────────────────────────────────────────── */}
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold tracking-[0.20em] uppercase text-muted-foreground/40 mb-2">
              Task Workspace
            </p>
            <h1 className="text-[30px] font-semibold tracking-tight text-foreground leading-none mb-2">
              Tasks
            </h1>
            <p className="text-[14px] text-muted-foreground/60 font-normal">
              Organise, prioritise and execute your work with AI assistance.
            </p>
          </div>
          <Button
            onClick={() => setDialogOpen(true)}
            className="flex-shrink-0 h-10 px-5 text-[13px] font-semibold gap-2 bg-foreground text-background hover:opacity-85 shadow-sm rounded-xl"
          >
            <Plus className="h-3.5 w-3.5" />
            New Task
          </Button>
        </div>

        {/* ── SEARCH ──────────────────────────────────────────────── */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/35 pointer-events-none" />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search tasks, projects or deadlines..."
            className="pl-11 pr-10 h-11 bg-card border-border text-[14px] placeholder:text-muted-foreground/35 rounded-xl shadow-sm shadow-black/[0.03] focus-visible:ring-1 focus-visible:ring-foreground/20"
          />
          {search && (
            <button onClick={() => setSearch("")}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground/35 hover:text-foreground/60 transition-colors">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* ── FILTERS ─────────────────────────────────────────────── */}
        <div className="flex flex-wrap items-center gap-3">
          <SegmentedControl
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { label: "All",      value: "all"       },
              { label: "Pending",  value: "pending"   },
              { label: "Done",     value: "completed" },
            ]}
          />
          <SegmentedControl
            value={priorityFilter}
            onChange={setPriorityFilter}
            options={[
              { label: "All",      value: "all"      },
              { label: "Critical", value: "critical" },
              { label: "High",     value: "high"     },
              { label: "Medium",   value: "medium"   },
              { label: "Low",      value: "low"      },
            ]}
          />
          <div className="flex items-center gap-2 ml-auto">
            {categories.length > 0 && (
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="h-9 px-3 text-[12px] font-semibold bg-card border-border rounded-lg w-[140px] text-muted-foreground/70">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent className="bg-card border-border text-[13px]">
                  <SelectItem value="all">All categories</SelectItem>
                  {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            )}
            <Select value={sort} onValueChange={setSort}>
              <SelectTrigger className="h-9 px-3 text-[12px] font-semibold bg-card border-border rounded-lg w-[130px] text-muted-foreground/70">
                <SelectValue placeholder="Sort" />
              </SelectTrigger>
              <SelectContent className="bg-card border-border text-[13px]">
                <SelectItem value="priority">By priority</SelectItem>
                <SelectItem value="deadline">By deadline</SelectItem>
                <SelectItem value="score">By AI score</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* ── AI BRIEFING ─────────────────────────────────────────── */}
        {!isLoading && (allTasks?.length ?? 0) > 0 && (
          <AiBriefingCard tasks={allTasks ?? []} />
        )}

        {/* ── COUNT ───────────────────────────────────────────────── */}
        {!isLoading && (
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground/40">
            {filtered.length} {filtered.length === 1 ? "task" : "tasks"}
          </p>
        )}

        {/* ── TASK LIST ───────────────────────────────────────────── */}
        {isLoading ? (
          <div className="space-y-2">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-[108px] rounded-2xl border border-border shimmer" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 rounded-2xl border border-dashed border-border">
            <Circle className="h-6 w-6 text-muted-foreground/20 mb-3" strokeWidth={1.5} />
            <p className="text-[14px] font-semibold text-muted-foreground/55">
              {search ? "No matching tasks" : "No tasks yet"}
            </p>
            {!search && (
              <p className="text-[12px] text-muted-foreground/40 mt-1.5">
                Create your first task to get started
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map(task => (
              <TaskCard
                key={task.id}
                task={task}
                onToggle={toggleComplete}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}

      </div>

      <TaskDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </AppLayout>
  );
}
