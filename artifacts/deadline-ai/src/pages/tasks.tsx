import { useState } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import {
  useListTasks,
  useCreateTask,
  useUpdateTask,
  useDeleteTask,
  getListTasksQueryKey,
  getGetTaskSummaryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  Plus,
  Search,
  Trash2,
  CheckCircle2,
  Circle,
  Clock,
  AlertTriangle,
  X,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useForm } from "react-hook-form";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";

type Priority = "low" | "medium" | "high" | "critical";

const priorityConfig: Record<
  Priority,
  { label: string; text: string; dot: string }
> = {
  critical: { label: "Critical", text: "text-destructive",              dot: "bg-destructive" },
  high:     { label: "High",     text: "text-warning",                  dot: "bg-warning" },
  medium:   { label: "Medium",   text: "text-primary/70",               dot: "bg-primary/50" },
  low:      { label: "Low",      text: "text-[hsl(225,55%,55%)]",       dot: "bg-[hsl(225,55%,38%)]" },
};

function PriorityPill({ priority }: { priority: string }) {
  const cfg = priorityConfig[priority as Priority] ?? priorityConfig.medium;
  return (
    <span className={`inline-flex items-center gap-1.5 text-[11px] font-medium tracking-wide ${cfg.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

interface TaskFormValues {
  title: string;
  description: string;
  priority: Priority;
  deadline: string;
  estimatedHours: string;
  category: string;
}

function TaskDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const createTask = useCreateTask();
  const { toast } = useToast();

  const form = useForm<TaskFormValues>({
    defaultValues: {
      title: "",
      description: "",
      priority: "medium",
      deadline: "",
      estimatedHours: "",
      category: "",
    },
  });

  async function onSubmit(values: TaskFormValues) {
    await createTask.mutateAsync(
      {
        data: {
          title: values.title,
          description: values.description || undefined,
          priority: values.priority,
          deadline: values.deadline || undefined,
          estimatedHours: values.estimatedHours
            ? parseFloat(values.estimatedHours)
            : undefined,
          category: values.category || undefined,
        },
      },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListTasksQueryKey() });
          qc.invalidateQueries({ queryKey: getGetTaskSummaryQueryKey() });
          toast({ title: "Task created" });
          form.reset();
          onClose();
        },
        onError: () => {
          toast({ title: "Failed to create task", variant: "destructive" });
        },
      }
    );
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-card border-border text-foreground max-w-[420px] p-6">
        <DialogHeader className="mb-5">
          <DialogTitle className="text-base font-semibold tracking-tight">
            New task
          </DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              rules={{ required: true }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[11px] uppercase tracking-widest text-muted-foreground/60">
                    Title
                  </FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="What needs to be done?"
                      autoFocus
                      className="bg-background border-border h-10 text-sm placeholder:text-muted-foreground/30"
                    />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[11px] uppercase tracking-widest text-muted-foreground/60">
                    Description
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      placeholder="Optional context..."
                      className="bg-background border-border resize-none text-sm placeholder:text-muted-foreground/30"
                      rows={2}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[11px] uppercase tracking-widest text-muted-foreground/60">
                      Priority
                    </FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className="bg-background border-border h-10 text-sm">
                        <SelectValue />
                      </SelectTrigger>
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
              <FormField
                control={form.control}
                name="estimatedHours"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[11px] uppercase tracking-widest text-muted-foreground/60">
                      Hours
                    </FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="number"
                        min="0"
                        step="0.5"
                        placeholder="2"
                        className="bg-background border-border h-10 text-sm"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="deadline"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[11px] uppercase tracking-widest text-muted-foreground/60">
                      Deadline
                    </FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="datetime-local"
                        className="bg-background border-border h-10 text-sm"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[11px] uppercase tracking-widest text-muted-foreground/60">
                      Category
                    </FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="Academic"
                        className="bg-background border-border h-10 text-sm"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" size="sm" onClick={onClose}
                className="text-muted-foreground hover:text-foreground text-xs">
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={createTask.isPending}
                className="text-xs px-4"
              >
                {createTask.isPending && (
                  <Loader2 className="h-3 w-3 animate-spin mr-1.5" />
                )}
                Create task
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export default function Tasks() {
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);

  const qc = useQueryClient();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const { toast } = useToast();

  const params: Record<string, unknown> = {};
  if (priorityFilter !== "all") params.priority = priorityFilter;
  if (statusFilter === "completed") params.completed = true;
  if (statusFilter === "pending") params.completed = false;

  const { data: tasks, isLoading } = useListTasks(
    params as Parameters<typeof useListTasks>[0]
  );

  const filtered = (tasks ?? []).filter((t) =>
    t.title.toLowerCase().includes(search.toLowerCase())
  );

  async function toggleComplete(id: number, completed: boolean) {
    await updateTask.mutateAsync(
      { id, data: { completed: !completed } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListTasksQueryKey() });
          qc.invalidateQueries({ queryKey: getGetTaskSummaryQueryKey() });
        },
      }
    );
  }

  async function handleDelete(id: number) {
    await deleteTask.mutateAsync(
      { id },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListTasksQueryKey() });
          qc.invalidateQueries({ queryKey: getGetTaskSummaryQueryKey() });
          toast({ title: "Task deleted" });
        },
      }
    );
  }

  return (
    <AppLayout>
      <div className="space-y-7">

        {/* Header */}
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs font-medium tracking-widest uppercase text-muted-foreground/60 mb-2">
              Task manager
            </p>
            <h1 className="text-[28px] font-light tracking-tight">Tasks</h1>
          </div>
          <Button
            onClick={() => setDialogOpen(true)}
            className="h-9 px-4 text-xs font-medium tracking-wide gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            New task
          </Button>
        </div>

        {/* Filters */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/40 pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
              className="pl-9 h-9 bg-card border-border text-sm placeholder:text-muted-foreground/30"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground/40 hover:text-foreground transition-colors"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger className="w-[130px] h-9 bg-card border-border text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-card border-border text-sm">
              <SelectItem value="all">All priorities</SelectItem>
              <SelectItem value="critical">Critical</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Low</SelectItem>
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[120px] h-9 bg-card border-border text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-card border-border text-sm">
              <SelectItem value="all">All status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Count */}
        {!isLoading && (
          <p className="text-[11px] text-muted-foreground/50 uppercase tracking-widest -mt-4">
            {filtered.length} {filtered.length === 1 ? "task" : "tasks"}
          </p>
        )}

        {/* List */}
        {isLoading ? (
          <div className="space-y-1.5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-[68px] rounded-xl border border-border shimmer" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 rounded-xl border border-dashed border-border/50">
            <Circle className="h-7 w-7 text-muted-foreground/20 mb-3" strokeWidth={1.5} />
            <p className="text-sm text-muted-foreground/60 font-medium">
              {search ? "No matching tasks" : "No tasks yet"}
            </p>
            {!search && (
              <p className="text-[12px] text-muted-foreground/40 mt-1">
                Create your first task to get started
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-1.5">
            {filtered.map((task) => {
              const isOverdue =
                !task.completed &&
                task.deadline &&
                new Date(task.deadline) < new Date();
              return (
                <div
                  key={task.id}
                  className={`group flex items-start gap-4 rounded-xl border bg-card px-4 py-3.5 transition-all duration-150 ${
                    task.completed
                      ? "border-border opacity-45"
                      : isOverdue
                      ? "border-destructive/20 hover:border-destructive/35"
                      : "border-border hover:border-foreground/15"
                  }`}
                  style={{
                    boxShadow: task.completed
                      ? "none"
                      : "0 1px 2px rgba(0,0,0,0.2)",
                  }}
                >
                  <button
                    onClick={() => toggleComplete(task.id, task.completed)}
                    className="mt-[1px] flex-shrink-0 text-muted-foreground/30 hover:text-success transition-colors duration-150"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="h-[18px] w-[18px] text-success/60" />
                    ) : (
                      <Circle className="h-[18px] w-[18px]" />
                    )}
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <p
                        className={`text-[14px] font-medium leading-snug ${
                          task.completed
                            ? "line-through text-muted-foreground/50"
                            : "text-foreground"
                        }`}
                      >
                        {task.title}
                      </p>
                      <button
                        onClick={() => handleDelete(task.id)}
                        className="opacity-0 group-hover:opacity-100 text-muted-foreground/30 hover:text-destructive/80 transition-all duration-150 flex-shrink-0 mt-[1px]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {task.description && (
                      <p className="text-[12px] text-muted-foreground/50 mt-0.5 line-clamp-1">
                        {task.description}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-3.5 mt-2">
                      <PriorityPill priority={task.priority} />
                      {task.category && (
                        <span className="text-[11px] text-muted-foreground/40 tracking-wide">
                          {task.category}
                        </span>
                      )}
                      {task.deadline && (
                        <span
                          className={`flex items-center gap-1 text-[11px] ${
                            isOverdue
                              ? "text-destructive/80"
                              : "text-muted-foreground/40"
                          }`}
                        >
                          {isOverdue ? (
                            <AlertTriangle className="h-3 w-3" />
                          ) : (
                            <Clock className="h-3 w-3" />
                          )}
                          {isOverdue ? "Overdue · " : ""}
                          {format(new Date(task.deadline), "MMM d, h:mm a")}
                        </span>
                      )}
                      {task.estimatedHours != null && (
                        <span className="text-[11px] text-muted-foreground/40">
                          {task.estimatedHours}h est.
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <TaskDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </AppLayout>
  );
}
