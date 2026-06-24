import { AppLayout } from "@/components/layout/app-layout";
import {
  useGetTodayTasks,
  useGetUpcomingDeadlines,
  useUpdateTask,
  getGetTodayTasksQueryKey,
  getGetUpcomingDeadlinesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { format, formatDistanceToNow, isToday, isTomorrow } from "date-fns";
import {
  Clock,
  Loader2,
  CheckCircle2,
  Circle,
} from "lucide-react";

const priorityAccent: Record<string, string> = {
  critical: "bg-destructive",
  high:     "bg-warning",
  medium:   "bg-foreground/25",
  low:      "bg-foreground/10",
};

const priorityDotColor: Record<string, string> = {
  critical: "bg-destructive",
  high:     "bg-warning",
  medium:   "bg-foreground/30",
  low:      "bg-muted-foreground/30",
};

function deadlineLabel(deadline: string) {
  const d = new Date(deadline);
  if (isToday(d)) return "Today";
  if (isTomorrow(d)) return "Tomorrow";
  return format(d, "EEE, MMM d");
}

export default function Planner() {
  const qc = useQueryClient();
  const updateTask = useUpdateTask();

  const { data: todayTasks, isLoading: loadingToday } = useGetTodayTasks();
  const { data: upcoming, isLoading: loadingUpcoming } = useGetUpcomingDeadlines();

  async function toggleComplete(id: number, completed: boolean) {
    await updateTask.mutateAsync(
      { id, data: { completed: !completed } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getGetTodayTasksQueryKey() });
          qc.invalidateQueries({ queryKey: getGetUpcomingDeadlinesQueryKey() });
        },
      }
    );
  }

  return (
    <AppLayout>
      <div className="space-y-10">

        {/* Header */}
        <div>
          <p className="text-sm text-muted-foreground mb-1 font-medium">
            {format(new Date(), "EEEE, MMMM d, yyyy")}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">Planner</h1>
        </div>

        {/* Today */}
        <section>
          <div className="flex items-center gap-2.5 mb-4">
            <h2 className="text-base font-semibold">Today's tasks</h2>
            <span className="text-xs text-muted-foreground tabular-nums">
              {todayTasks?.length ?? 0}
            </span>
          </div>

          {loadingToday ? (
            <div className="space-y-1.5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 rounded-xl border border-border bg-card animate-pulse" />
              ))}
            </div>
          ) : !todayTasks?.length ? (
            <div className="flex flex-col items-center justify-center py-12 rounded-xl border border-dashed border-border">
              <CheckCircle2 className="h-7 w-7 text-success/40 mb-3" strokeWidth={1.5} />
              <p className="text-sm text-muted-foreground">You're all caught up</p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {todayTasks.map((task, i) => (
                <div
                  key={task.id}
                  className="flex items-center gap-4 rounded-xl border border-border bg-card px-4 py-3.5 hover:border-foreground/15 transition-colors duration-150"
                >
                  <span className="text-xs text-muted-foreground/40 font-mono w-4 text-right flex-shrink-0">
                    {i + 1}
                  </span>
                  <div
                    className={`w-0.5 h-5 rounded-full flex-shrink-0 ${
                      priorityAccent[task.priority] ?? "bg-foreground/10"
                    }`}
                  />
                  <button
                    onClick={() => toggleComplete(task.id, task.completed)}
                    className="flex-shrink-0 text-muted-foreground/40 hover:text-success transition-colors duration-150"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="h-4 w-4 text-success" />
                    ) : (
                      <Circle className="h-4 w-4" />
                    )}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p
                      className={`text-sm font-medium ${
                        task.completed ? "line-through text-muted-foreground" : "text-foreground"
                      }`}
                    >
                      {task.title}
                    </p>
                    {task.category && (
                      <p className="text-xs text-muted-foreground/50 mt-0.5">{task.category}</p>
                    )}
                  </div>
                  <div className="text-right flex-shrink-0">
                    {task.deadline && (
                      <p className="text-xs text-muted-foreground/60">
                        {format(new Date(task.deadline), "h:mm a")}
                      </p>
                    )}
                    {task.estimatedHours != null && (
                      <p className="text-xs text-muted-foreground/40">
                        {task.estimatedHours}h
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Upcoming */}
        <section>
          <div className="flex items-center gap-2.5 mb-4">
            <h2 className="text-base font-semibold">Upcoming</h2>
            <span className="text-xs text-muted-foreground/60 bg-muted/30 px-2 py-0.5 rounded-full">
              next 7 days
            </span>
          </div>

          {loadingUpcoming ? (
            <div className="space-y-1.5">
              {[1, 2].map((i) => (
                <div key={i} className="h-16 rounded-xl border border-border bg-card animate-pulse" />
              ))}
            </div>
          ) : !upcoming?.length ? (
            <div className="flex flex-col items-center justify-center py-12 rounded-xl border border-dashed border-border">
              <p className="text-sm text-muted-foreground">Clear ahead — nothing due</p>
            </div>
          ) : (
            <div className="relative">
              <div className="absolute left-[11px] top-3 bottom-3 w-px bg-border" />
              <div className="space-y-2 pl-8">
                {upcoming.map((task) => {
                  const deadline = new Date(task.deadline!);
                  const isPast = deadline < new Date();
                  return (
                    <div key={task.id} className="relative">
                      <div
                        className={`absolute -left-[25px] top-4 w-2.5 h-2.5 rounded-full border-2 border-background ${
                          priorityDotColor[task.priority] ?? "bg-muted-foreground/30"
                        }`}
                      />
                      <div className="rounded-xl border border-border bg-card px-4 py-3.5 hover:border-foreground/15 transition-colors duration-150">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">
                              {task.title}
                            </p>
                            {task.category && (
                              <p className="text-xs text-muted-foreground/50 mt-0.5">
                                {task.category}
                              </p>
                            )}
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p
                              className={`text-xs font-medium ${
                                isPast ? "text-destructive" : "text-muted-foreground"
                              }`}
                            >
                              {deadlineLabel(task.deadline!)}
                            </p>
                            <p className="text-xs text-muted-foreground/50 mt-0.5">
                              {format(deadline, "h:mm a")}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 mt-2">
                          <span className="text-xs text-muted-foreground/50 flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatDistanceToNow(deadline, { addSuffix: true })}
                          </span>
                          {task.estimatedHours != null && (
                            <span className="text-xs text-muted-foreground/50">
                              {task.estimatedHours}h est.
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

      </div>
    </AppLayout>
  );
}
