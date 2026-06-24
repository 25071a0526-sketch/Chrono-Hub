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
import { Form, FormField, FormItem, FormLabel, FormControl } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";

type Priority = "low" | "medium" | "high" | "critical";

const priorityConfig: Record<
  Priority,
  { label: string; textColor: string; dotColor: string }
> = {
  critical: { label: "Critical", textColor: "text-destructive", dotColor: "bg-destructive" },
  high:     { label: "High",     textColor: "text-warning",     dotColor: "bg-warning" },
  medium:   { label: "Medium",   textColor: "text-foreground/60", dotColor: "bg-foreground/30" },
  low:      { label: "Low",      textColor: "text-muted-foreground", dotColor: "bg-muted-foreground/40" },
};

function PriorityDot({ priority }: { priority: string }) {
  const cfg = priorityConfig[priority as Priority] ?? priorityConfig.medium;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${cfg.textColor}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dotColor}`} />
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
          estimatedHours: values.estimatedHours ? parseFloat(values.estimatedHours) : undefined,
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
      <DialogContent className="bg-card border-border text-foreground max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">New task</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-1">
            <FormField
              control={form.control}
              name="title"
              rules={{ required: true }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm text-muted-foreground">Title</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="What needs to be done?"
                      autoFocus
                      className="bg-background border-border h-10 text-sm"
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
                  <FormLabel className="text-sm text-muted-foreground">Description</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      placeholder="Optional context..."
                      className="bg-background border-border resize-none text-sm"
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
                    <FormLabel className="text-sm text-muted-foreground">Priority</FormLabel>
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
                    <FormLabel className="text-sm text-muted-foreground">Est. hours</FormLabel>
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
                    <FormLabel className="text-sm text-muted-foreground">Deadline</FormLabel>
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
                    <FormLabel className="text-sm text-muted-foreground">Category</FormLabel>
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
            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="ghost" size="sm" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={createTask.isPending}>
                {createTask.isPending && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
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
      <div className="space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Tasks</h1>
            {!isLoading && (
              <p className="text-sm text-muted-foreground mt-0.5">
                {filtered.length} {filtered.length === 1 ? "task" : "tasks"}
              </p>
            )}
          </div>
          <Button
            onClick={() => setDialogOpen(true)}
            size="sm"
            className="h-9"
          >
            <Plus className="h-4 w-4 mr-1.5" />
            New task
          </Button>
        </div>

        {/* Filters */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search..."
              className="pl-8 h-9 bg-card border-border text-sm"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground/60 hover:text-foreground transition-colors"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger className="w-32 h-9 bg-card border-border text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-card border-border">
              <SelectItem value="all">All priorities</SelectItem>
              <SelectItem value="critical">Critical</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Low</SelectItem>
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-32 h-9 bg-card border-border text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-card border-border">
              <SelectItem value="all">All status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Task list */}
        {isLoading ? (
          <div className="space-y-1.5">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-16 rounded-xl border border-border bg-card animate-pulse"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 rounded-xl border border-dashed border-border">
            <Circle className="h-8 w-8 text-muted-foreground/25 mb-3" />
            <p className="text-muted-foreground font-medium">
              {search ? "No matching tasks" : "No tasks yet"}
            </p>
            <p className="text-sm text-muted-foreground/60 mt-1">
              {search
                ? "Try a different search term"
                : "Create your first task to get started"}
            </p>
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
                  className={`group flex items-start gap-3.5 rounded-xl border bg-card px-4 py-3.5 transition-all duration-150 ${
                    task.completed
                      ? "border-border opacity-50"
                      : isOverdue
                      ? "border-destructive/25 hover:border-destructive/40"
                      : "border-border hover:border-foreground/20"
                  }`}
                >
                  <button
                    onClick={() => toggleComplete(task.id, task.completed)}
                    className="mt-0.5 flex-shrink-0 text-muted-foreground/40 hover:text-success transition-colors duration-150"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="h-4.5 w-4.5 text-success" />
                    ) : (
                      <Circle className="h-[18px] w-[18px]" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <p
                        className={`text-sm font-medium leading-snug ${
                          task.completed
                            ? "line-through text-muted-foreground"
                            : "text-foreground"
                        }`}
                      >
                        {task.title}
                      </p>
                      <button
                        onClick={() => handleDelete(task.id)}
                        className="opacity-0 group-hover:opacity-100 text-muted-foreground/40 hover:text-destructive transition-all duration-150 flex-shrink-0 mt-0.5"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {task.description && (
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                        {task.description}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-3 mt-2">
                      <PriorityDot priority={task.priority} />
                      {task.category && (
                        <span className="text-xs text-muted-foreground/60">
                          {task.category}
                        </span>
                      )}
                      {task.deadline && (
                        <span
                          className={`flex items-center gap-1 text-xs ${
                            isOverdue
                              ? "text-destructive"
                              : "text-muted-foreground/60"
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
                        <span className="text-xs text-muted-foreground/60">
                          {task.estimatedHours}h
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
