import { useState } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import {
  useListTasks,
  useCreateTask,
  useUpdateTask,
  useDeleteTask,
  getListTasksQueryKey,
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
  Flame,
  AlertTriangle,
  ChevronDown,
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
import { Form, FormField, FormItem, FormLabel, FormControl } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";

type Priority = "low" | "medium" | "high" | "critical";

const priorityConfig: Record<Priority, { label: string; color: string; dot: string }> = {
  critical: { label: "Critical", color: "text-destructive", dot: "bg-destructive" },
  high: { label: "High", color: "text-warning", dot: "bg-warning" },
  medium: { label: "Medium", color: "text-primary", dot: "bg-primary" },
  low: { label: "Low", color: "text-muted-foreground", dot: "bg-muted-foreground" },
};

function PriorityBadge({ priority }: { priority: string }) {
  const cfg = priorityConfig[priority as Priority] ?? priorityConfig.medium;
  return (
    <span className={`flex items-center gap-1.5 text-xs font-medium ${cfg.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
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

function TaskDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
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
          estimatedHours: values.estimatedHours ? parseFloat(values.estimatedHours) : undefined,
          category: values.category || undefined,
        },
      },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListTasksQueryKey() });
          qc.invalidateQueries({ queryKey: ["getTaskSummary"] });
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
      <DialogContent className="bg-card border-border text-foreground max-w-lg">
        <DialogHeader>
          <DialogTitle>New Task</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              rules={{ required: true }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="What needs to be done?"
                      data-testid="input-task-title"
                      className="bg-background border-border"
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
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      placeholder="Optional details..."
                      className="bg-background border-border resize-none"
                      rows={2}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Priority</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className="bg-background border-border" data-testid="select-priority">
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
                    <FormLabel>Est. Hours</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="number"
                        min="0"
                        step="0.5"
                        placeholder="e.g. 2"
                        className="bg-background border-border"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="deadline"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Deadline</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="datetime-local"
                        className="bg-background border-border"
                        data-testid="input-deadline"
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
                    <FormLabel>Category</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="e.g. Academic"
                        className="bg-background border-border"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={createTask.isPending} data-testid="button-create-task">
                {createTask.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Create Task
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

  const { data: tasks, isLoading } = useListTasks(params as Parameters<typeof useListTasks>[0]);

  const filtered = (tasks ?? []).filter((t) =>
    t.title.toLowerCase().includes(search.toLowerCase())
  );

  async function toggleComplete(id: number, completed: boolean) {
    await updateTask.mutateAsync(
      { id, data: { completed: !completed } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListTasksQueryKey() });
          qc.invalidateQueries({ queryKey: ["getTaskSummary"] });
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
          qc.invalidateQueries({ queryKey: ["getTaskSummary"] });
          toast({ title: "Task deleted" });
        },
      }
    );
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Tasks</h1>
            <p className="text-muted-foreground text-sm mt-1">
              {filtered.length} task{filtered.length !== 1 ? "s" : ""}
            </p>
          </div>
          <Button onClick={() => setDialogOpen(true)} data-testid="button-new-task">
            <Plus className="h-4 w-4 mr-2" /> New Task
          </Button>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
              className="pl-9 bg-card border-border"
              data-testid="input-search"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger className="w-36 bg-card border-border" data-testid="select-filter-priority">
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent className="bg-card border-border">
              <SelectItem value="all">All Priorities</SelectItem>
              <SelectItem value="critical">Critical</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Low</SelectItem>
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-36 bg-card border-border" data-testid="select-filter-status">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent className="bg-card border-border">
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 rounded-xl border border-dashed border-border">
            <Circle className="h-10 w-10 mx-auto text-muted-foreground/40 mb-3" />
            <p className="text-muted-foreground font-medium">No tasks found</p>
            <p className="text-muted-foreground/60 text-sm mt-1">
              {search ? "Try a different search term" : "Create your first task to get started"}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((task) => {
              const isOverdue =
                !task.completed &&
                task.deadline &&
                new Date(task.deadline) < new Date();
              return (
                <div
                  key={task.id}
                  data-testid={`card-task-${task.id}`}
                  className={`group flex items-start gap-4 rounded-xl border bg-card p-4 transition-all hover:border-primary/30 ${
                    task.completed
                      ? "border-border opacity-60"
                      : isOverdue
                      ? "border-destructive/30"
                      : "border-border"
                  }`}
                >
                  <button
                    onClick={() => toggleComplete(task.id, task.completed)}
                    className="mt-0.5 flex-shrink-0 text-muted-foreground hover:text-success transition-colors"
                    data-testid={`button-toggle-${task.id}`}
                  >
                    {task.completed ? (
                      <CheckCircle2 className="h-5 w-5 text-success" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p
                          className={`font-medium leading-snug ${
                            task.completed ? "line-through text-muted-foreground" : ""
                          }`}
                        >
                          {task.title}
                        </p>
                        {task.description && (
                          <p className="text-sm text-muted-foreground mt-1 line-clamp-1">
                            {task.description}
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => handleDelete(task.id)}
                        className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all flex-shrink-0"
                        data-testid={`button-delete-${task.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 mt-2">
                      <PriorityBadge priority={task.priority} />
                      {task.category && (
                        <span className="text-xs text-muted-foreground bg-muted/30 px-2 py-0.5 rounded-full">
                          {task.category}
                        </span>
                      )}
                      {task.deadline && (
                        <span
                          className={`flex items-center gap-1 text-xs ${
                            isOverdue ? "text-destructive" : "text-muted-foreground"
                          }`}
                        >
                          {isOverdue ? (
                            <AlertTriangle className="h-3 w-3" />
                          ) : (
                            <Clock className="h-3 w-3" />
                          )}
                          {isOverdue ? "Overdue — " : ""}
                          {format(new Date(task.deadline), "MMM d, h:mm a")}
                        </span>
                      )}
                      {task.estimatedHours && (
                        <span className="text-xs text-muted-foreground">
                          {task.estimatedHours}h estimated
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
