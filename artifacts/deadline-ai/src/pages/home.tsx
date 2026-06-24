import { AppLayout } from "@/components/layout/app-layout";
import {
  useGetDailyMission,
  useGetTaskSummary,
  useGetTodayTasks,
} from "@workspace/api-client-react";
import { format } from "date-fns";
import { CheckCircle2, Circle, Clock, ArrowUpRight } from "lucide-react";
import { Link } from "wouter";

const POETIC_QUOTES = [
  "Time is not a river that passes — it is the canvas upon which you build empires.",
  "Every deadline is a quiet dare from the future. Accept it with grace.",
  "The clock does not wait for inspiration. Make peace with the hour.",
  "What is due tomorrow was born in the decisions of today.",
  "Discipline is just another word for devotion to what matters most.",
];

const dailyQuote = POETIC_QUOTES[new Date().getDay() % POETIC_QUOTES.length];

const priorityBar: Record<string, string> = {
  critical: "bg-destructive",
  high:     "bg-warning",
  medium:   "bg-primary/50",
  low:      "bg-[hsl(225,55%,38%)]",
};

function SkeletonRow() {
  return <div className="h-[58px] rounded-xl border border-border shimmer" />;
}

export default function Home() {
  const { data: mission } = useGetDailyMission();
  const { data: summary } = useGetTaskSummary();
  const { data: todayTasks, isLoading } = useGetTodayTasks();

  return (
    <AppLayout>
      <div className="space-y-12">

        {/* Header */}
        <div>
          <p className="text-xs font-bold tracking-widest uppercase text-muted-foreground/50 mb-4">
            {format(new Date(), "EEEE, MMMM d, yyyy")}
          </p>

          {/* Poetic quote heading */}
          <h1 className="text-[13px] font-semibold uppercase tracking-[0.18em] text-primary/70 mb-3">
            Today's Intention
          </h1>
          <blockquote className="text-[22px] font-normal tracking-tight text-foreground leading-[1.35] max-w-xl mb-5 border-l-2 border-primary/30 pl-5">
            {dailyQuote}
          </blockquote>

          {/* AI mission if loaded */}
          {mission?.mission && (
            <div className="mt-5">
              <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground/40 mb-2">
                Mission
              </p>
              <p className="text-[16px] font-normal text-foreground/80 leading-relaxed">
                {mission.mission}
              </p>
              {mission.recommendation && (
                <p className="mt-2 text-[13px] text-muted-foreground/60 leading-relaxed max-w-lg">
                  {mission.recommendation}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: "Completed", value: summary?.completed ?? "·", accent: "text-success" },
            { label: "Pending",   value: summary?.pending   ?? "·", accent: "text-foreground" },
            { label: "Overdue",   value: summary?.overdue   ?? "·", accent: (summary?.overdue ?? 0) > 0 ? "text-destructive" : "text-foreground" },
            { label: "Critical",  value: summary?.critical  ?? "·", accent: (summary?.critical ?? 0) > 0 ? "text-destructive" : "text-foreground" },
          ].map((stat) => (
            <div key={stat.label} className="surface-elevated px-5 py-5 rounded-xl">
              <div className={`text-[30px] font-normal tabular-nums leading-none ${stat.accent}`}>
                {stat.value}
              </div>
              <div className="text-[10px] font-bold text-muted-foreground/50 uppercase tracking-widest mt-2.5">
                {stat.label}
              </div>
            </div>
          ))}
        </div>

        {/* Today */}
        <div>
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-[11px] font-bold text-foreground/70 uppercase tracking-widest">
              Today's tasks
            </h2>
            <Link
              href="/tasks"
              className="flex items-center gap-1 text-xs text-primary hover:text-primary/80 font-semibold transition-colors duration-150 tracking-wide"
            >
              All tasks
              <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="space-y-1.5">
            {isLoading ? (
              [1, 2, 3].map((i) => <SkeletonRow key={i} />)
            ) : !todayTasks?.length ? (
              <div className="flex flex-col items-center justify-center py-16 rounded-xl border border-dashed border-border/60">
                <CheckCircle2 className="h-6 w-6 text-success/40 mb-3" strokeWidth={1.5} />
                <p className="text-sm text-muted-foreground/60">Nothing due today</p>
              </div>
            ) : (
              todayTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center gap-4 rounded-xl surface px-4 py-3.5 hover:border-foreground/15 transition-all duration-150"
                >
                  <div
                    className={`w-[3px] h-5 rounded-full flex-shrink-0 ${
                      priorityBar[task.priority] ?? "bg-foreground/10"
                    }`}
                  />
                  {task.completed ? (
                    <CheckCircle2 className="h-4 w-4 text-success/70 flex-shrink-0" />
                  ) : (
                    <Circle className="h-4 w-4 text-muted-foreground/30 flex-shrink-0" />
                  )}
                  <span
                    className={`flex-1 text-[14px] font-medium ${
                      task.completed
                        ? "line-through text-muted-foreground/50"
                        : "text-foreground"
                    }`}
                  >
                    {task.title}
                  </span>
                  {task.category && (
                    <span className="text-[11px] text-muted-foreground/40 tracking-wide hidden sm:block">
                      {task.category}
                    </span>
                  )}
                  {task.deadline && (
                    <span className="flex items-center gap-1 text-[11px] text-muted-foreground/50 flex-shrink-0">
                      <Clock className="h-3 w-3" />
                      {format(new Date(task.deadline), "h:mm a")}
                    </span>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </AppLayout>
  );
}
