import { AppLayout } from "@/components/layout/app-layout";
import {
  useGetDailyMission,
  useGetTaskSummary,
  useGetTodayTasks,
} from "@workspace/api-client-react";
import { format } from "date-fns";
import { CheckCircle2, Circle, Clock, ArrowRight } from "lucide-react";
import { Link } from "wouter";

const priorityAccent: Record<string, string> = {
  critical: "bg-destructive",
  high: "bg-warning",
  medium: "bg-foreground/30",
  low: "bg-foreground/15",
};

export default function Home() {
  const { data: mission } = useGetDailyMission();
  const { data: summary } = useGetTaskSummary();
  const { data: todayTasks, isLoading: loadingTasks } = useGetTodayTasks();

  return (
    <AppLayout>
      <div className="space-y-10">

        {/* Header */}
        <div>
          <p className="text-sm text-muted-foreground mb-1 font-medium">
            {format(new Date(), "EEEE, MMMM d")}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground leading-tight">
            {mission?.mission || "Good to see you."}
          </h1>
          {mission?.recommendation && (
            <p className="mt-2 text-muted-foreground max-w-xl leading-relaxed">
              {mission.recommendation}
            </p>
          )}
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-4 gap-3">
          {[
            {
              label: "Completed",
              value: summary?.completed ?? "—",
              color: "text-success",
            },
            {
              label: "Pending",
              value: summary?.pending ?? "—",
              color: "text-foreground",
            },
            {
              label: "Overdue",
              value: summary?.overdue ?? "—",
              color: summary?.overdue ? "text-destructive" : "text-foreground",
            },
            {
              label: "Critical",
              value: summary?.critical ?? "—",
              color: summary?.critical ? "text-warning" : "text-foreground",
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-border bg-card px-5 py-4"
            >
              <div className={`text-2xl font-semibold tabular-nums ${stat.color}`}>
                {stat.value}
              </div>
              <div className="text-sm text-muted-foreground mt-1">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Today's tasks */}
        <div>
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-semibold text-foreground">Today's tasks</h2>
            <Link
              href="/tasks"
              className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors duration-150"
            >
              All tasks
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loadingTasks ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-14 rounded-xl border border-border bg-card animate-pulse"
                />
              ))}
            </div>
          ) : !todayTasks?.length ? (
            <div className="flex flex-col items-center justify-center py-14 rounded-xl border border-dashed border-border">
              <CheckCircle2 className="h-7 w-7 text-success/50 mb-3" />
              <p className="text-muted-foreground font-medium">Nothing due today</p>
              <p className="text-sm text-muted-foreground/60 mt-1">
                Tasks with deadlines today will appear here
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {todayTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center gap-4 rounded-xl border border-border bg-card px-4 py-3.5 hover:border-foreground/20 transition-colors duration-150"
                >
                  <div
                    className={`w-1 h-6 rounded-full flex-shrink-0 ${
                      priorityAccent[task.priority] ?? "bg-foreground/20"
                    }`}
                  />
                  {task.completed ? (
                    <CheckCircle2 className="h-4 w-4 text-success flex-shrink-0" />
                  ) : (
                    <Circle className="h-4 w-4 text-muted-foreground/40 flex-shrink-0" />
                  )}
                  <span
                    className={`flex-1 text-sm font-medium ${
                      task.completed
                        ? "line-through text-muted-foreground"
                        : "text-foreground"
                    }`}
                  >
                    {task.title}
                  </span>
                  {task.category && (
                    <span className="text-xs text-muted-foreground/60 hidden sm:block">
                      {task.category}
                    </span>
                  )}
                  {task.deadline && (
                    <span className="flex items-center gap-1 text-xs text-muted-foreground flex-shrink-0">
                      <Clock className="h-3 w-3" />
                      {format(new Date(task.deadline), "h:mm a")}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
