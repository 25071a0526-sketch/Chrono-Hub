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
import { Clock, Loader2, CheckCircle2, Circle } from "lucide-react";

const priorityBar: Record<string, string> = {
  critical: "bg-destructive",
  high:     "bg-warning",
  medium:   "bg-primary/40",
  low:      "bg-[hsl(225,55%,38%)]",
};

const priorityDot: Record<string, string> = {
  critical: "bg-destructive",
  high:     "bg-warning",
  medium:   "bg-primary/50",
  low:      "bg-[hsl(225,55%,38%)]",
};

function deadlineLabel(deadline: string) {
  const d = new Date(deadline);
  if (isToday(d)) return "Today";
  if (isTomorrow(d)) return "Tomorrow";
  return format(d, "EEE, MMM d");
}

function SkeletonRow({ h = "h-[62px]" }: { h?: string }) {
  return <div className={`${h} rounded-xl border border-border shimmer`} />;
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
      <div className="space-y-12">

        {/* Header */}
        <div>
          <p className="text-xs font-medium tracking-widest uppercase text-muted-foreground/60 mb-2">
            {format(new Date(), "EEEE, MMMM d, yyyy")}
          </p>
          <h1 className="text-[28px] font-light tracking-tight">Planner</h1>
        </div>

        {/* Today */}
        <section>
          <div className="flex items-center gap-3 mb-5">
            <h2 className="text-[11px] font-semibold text-muted-foreground/50 uppercase tracking-widest">
              Today's tasks
            </h2>
            {!loadingToday && (
              <span className="text-[11px] text-muted-foreground/40 tabular-nums">
                {todayTasks?.length ?? 0}
              </span>
            )}
          </div>

          {loadingToday ? (
            <div className="space-y-1.5">
              {[1, 2, 3].map((i) => <SkeletonRow key={i} />)}
            </div>
          ) : !todayTasks?.length ? (
            <div className="flex flex-col items-center justify-center py-14 rounded-xl border border-dashed border-border/50">
              <CheckCircle2
                className="h-6 w-6 text-success/35 mb-3"
                strokeWidth={1.5}
              />
              <p className="text-sm text-muted-foreground/50">
                You're all caught up
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {todayTasks.map((task, i) => (
                <div
                  key={task.id}
                  className="flex items-center gap-4 rounded-xl surface px-4 py-3.5 hover:border-foreground/15 transition-all duration-150"
                  style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.2)" }}
                >
                  <span className="text-[11px] text-muted-foreground/30 font-mono w-4 text-right flex-shrink-0">
                    {i + 1}
                  </span>
                  <div
                    className={`w-[2px] h-5 rounded-full flex-shrink-0 ${
                      priorityBar[task.priority] ?? "bg-foreground/10"
                    }`}
                  />
                  <button
                    onClick={() => toggleComplete(task.id, task.completed)}
                    className="flex-shrink-0 text-muted-foreground/25 hover:text-success transition-colors duration-150"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="h-4 w-4 text-success/60" />
                    ) : (
                      <Circle className="h-4 w-4" />
                    )}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p
                      className={`text-[14px] font-medium leading-tight ${
                        task.completed
                          ? "line-through text-muted-foreground/40"
                          : "text-foreground"
                      }`}
                    >
                      {task.title}
                    </p>
                    {task.category && (
                      <p className="text-[11px] text-muted-foreground/40 mt-0.5 tracking-wide">
                        {task.category}
                      </p>
                    )}
                  </div>
                  <div className="text-right flex-shrink-0">
                    {task.deadline && (
                      <p className="text-[12px] text-muted-foreground/50">
                        {format(new Date(task.deadline), "h:mm a")}
                      </p>
                    )}
                    {task.estimatedHours != null && (
                      <p className="text-[11px] text-muted-foreground/30 mt-0.5">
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
          <div className="flex items-center gap-3 mb-5">
            <h2 className="text-[11px] font-semibold text-muted-foreground/50 uppercase tracking-widest">
              Upcoming
            </h2>
            <span className="text-[11px] text-muted-foreground/30 tracking-wide">
              next 7 days
            </span>
          </div>

          {loadingUpcoming ? (
            <div className="space-y-1.5">
              {[1, 2].map((i) => <SkeletonRow key={i} h="h-[72px]" />)}
            </div>
          ) : !upcoming?.length ? (
            <div className="flex flex-col items-center justify-center py-14 rounded-xl border border-dashed border-border/50">
              <p className="text-sm text-muted-foreground/50">
                Clear ahead — nothing due this week
              </p>
            </div>
          ) : (
            <div className="relative">
              <div className="absolute left-[10px] top-4 bottom-4 w-px bg-border/60" />
              <div className="space-y-2 pl-8">
                {upcoming.map((task) => {
                  const deadline = new Date(task.deadline!);
                  const isPast = deadline < new Date();
                  return (
                    <div key={task.id} className="relative">
                      <div
                        className={`absolute -left-[26px] top-[18px] w-2.5 h-2.5 rounded-full border-2 border-background ${
                          priorityDot[task.priority] ?? "bg-muted-foreground/30"
                        }`}
                      />
                      <div
                        className="surface rounded-xl px-4 py-3.5 hover:border-foreground/15 transition-all duration-150"
                        style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.2)" }}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[14px] font-medium text-foreground truncate">
                              {task.title}
                            </p>
                            {task.category && (
                              <p className="text-[11px] text-muted-foreground/40 mt-0.5 tracking-wide">
                                {task.category}
                              </p>
                            )}
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p
                              className={`text-[12px] font-medium ${
                                isPast
                                  ? "text-destructive/70"
                                  : "text-muted-foreground/70"
                              }`}
                            >
                              {deadlineLabel(task.deadline!)}
                            </p>
                            <p className="text-[11px] text-muted-foreground/40 mt-0.5">
                              {format(deadline, "h:mm a")}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4 mt-2.5">
                          <span className="text-[11px] text-muted-foreground/40 flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatDistanceToNow(deadline, { addSuffix: true })}
                          </span>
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
            </div>
          )}
        </section>

      </div>
    </AppLayout>
  );
}
