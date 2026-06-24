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
  Calendar,
  Clock,
  Loader2,
  CheckCircle2,
  Circle,
  AlertTriangle,
  Flame,
} from "lucide-react";

const priorityDotColor: Record<string, string> = {
  critical: "bg-destructive",
  high: "bg-warning",
  medium: "bg-primary",
  low: "bg-muted-foreground",
};

const priorityBarColor: Record<string, string> = {
  critical: "bg-destructive",
  high: "bg-warning",
  medium: "bg-primary",
  low: "bg-muted-foreground/40",
};

function deadlineLabel(deadline: string) {
  const d = new Date(deadline);
  if (isToday(d)) return "Today";
  if (isTomorrow(d)) return "Tomorrow";
  return format(d, "EEEE, MMM d");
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
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Planner</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {format(new Date(), "EEEE, MMMM d, yyyy")}
          </p>
        </div>

        {/* Today's Schedule */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Flame className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold">Today's Focus</h2>
            <span className="text-xs text-muted-foreground bg-muted/40 px-2 py-0.5 rounded-full">
              {todayTasks?.length ?? 0} tasks
            </span>
          </div>

          {loadingToday ? (
            <div className="flex justify-center py-10">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : !todayTasks?.length ? (
            <div className="text-center py-10 rounded-xl border border-dashed border-border">
              <CheckCircle2 className="h-8 w-8 mx-auto text-success/50 mb-2" />
              <p className="text-muted-foreground text-sm">You're all caught up for today</p>
            </div>
          ) : (
            <div className="space-y-2">
              {todayTasks.map((task, i) => (
                <div
                  key={task.id}
                  data-testid={`card-today-${task.id}`}
                  className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 hover:border-primary/30 transition-colors"
                >
                  <div className="text-xs text-muted-foreground font-mono w-4 text-center">
                    {i + 1}
                  </div>
                  <div
                    className={`w-0.5 h-8 rounded-full flex-shrink-0 ${
                      priorityBarColor[task.priority] ?? "bg-muted-foreground/40"
                    }`}
                  />
                  <button
                    onClick={() => toggleComplete(task.id, task.completed)}
                    className="flex-shrink-0 text-muted-foreground hover:text-success transition-colors"
                    data-testid={`button-toggle-today-${task.id}`}
                  >
                    {task.completed ? (
                      <CheckCircle2 className="h-5 w-5 text-success" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className={`font-medium text-sm ${task.completed ? "line-through text-muted-foreground" : ""}`}>
                      {task.title}
                    </p>
                    {task.category && (
                      <p className="text-xs text-muted-foreground mt-0.5">{task.category}</p>
                    )}
                  </div>
                  <div className="text-right flex-shrink-0">
                    {task.deadline && (
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(task.deadline), "h:mm a")}
                      </p>
                    )}
                    {task.estimatedHours && (
                      <p className="text-xs text-muted-foreground/60">
                        {task.estimatedHours}h
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Upcoming Deadlines Timeline */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold">Upcoming Deadlines</h2>
            <span className="text-xs text-muted-foreground bg-muted/40 px-2 py-0.5 rounded-full">
              Next 7 days
            </span>
          </div>

          {loadingUpcoming ? (
            <div className="flex justify-center py-10">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : !upcoming?.length ? (
            <div className="text-center py-10 rounded-xl border border-dashed border-border">
              <Calendar className="h-8 w-8 mx-auto text-muted-foreground/40 mb-2" />
              <p className="text-muted-foreground text-sm">No upcoming deadlines in the next 7 days</p>
            </div>
          ) : (
            <div className="relative">
              <div className="absolute left-4 top-0 bottom-0 w-px bg-border" />
              <div className="space-y-3 pl-10">
                {upcoming.map((task) => {
                  const deadline = new Date(task.deadline!);
                  const isPast = deadline < new Date();
                  return (
                    <div
                      key={task.id}
                      data-testid={`card-upcoming-${task.id}`}
                      className="relative"
                    >
                      <div
                        className={`absolute -left-7 top-3.5 w-3 h-3 rounded-full border-2 border-background ${
                          priorityDotColor[task.priority] ?? "bg-muted-foreground"
                        }`}
                      />
                      <div className="rounded-xl border border-border bg-card p-4 hover:border-primary/30 transition-colors">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-medium text-sm">{task.title}</p>
                            {task.category && (
                              <p className="text-xs text-muted-foreground mt-0.5">{task.category}</p>
                            )}
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className={`text-xs font-medium ${isPast ? "text-destructive" : "text-muted-foreground"}`}>
                              {deadlineLabel(task.deadline!)}
                            </p>
                            <p className="text-xs text-muted-foreground/60 mt-0.5">
                              {format(deadline, "h:mm a")}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 mt-2">
                          <span
                            className={`flex items-center gap-1 text-xs ${
                              priorityDotColor[task.priority]?.replace("bg-", "text-") ?? "text-muted-foreground"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                priorityDotColor[task.priority] ?? "bg-muted-foreground"
                              }`}
                            />
                            {task.priority}
                          </span>
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatDistanceToNow(deadline, { addSuffix: true })}
                          </span>
                          {task.estimatedHours && (
                            <span className="text-xs text-muted-foreground">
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
