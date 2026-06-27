import { AppLayout } from "@/components/layout/app-layout";
import {
  useGetDailyMission,
  useGetTaskSummary,
  useGetTodayTasks,
  type TaskSummary,
} from "@workspace/api-client-react";
import { format } from "date-fns";
import { CheckCircle2, Circle, Clock, ArrowRight, Sparkles } from "lucide-react";
import { Link } from "wouter";

/* ── Derived intelligence ─────────────────────────────────────────── */
function useSmartMetrics(summary: TaskSummary | undefined) {
  const total     = summary?.total      ?? 0;
  const completed = summary?.completed  ?? 0;
  const overdue   = summary?.overdue    ?? 0;
  const pending   = summary?.pending    ?? 0;

  const focusScore = total > 0
    ? Math.max(0, Math.min(100, Math.round((completed / total) * 100 - overdue * 8)))
    : 0;

  const now      = new Date();
  const msLeft   = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59).getTime() - now.getTime();
  const hoursLeft = Math.floor(msLeft / 3_600_000);
  const minsLeft  = Math.floor((msLeft % 3_600_000) / 60_000);
  const timeRemaining = `${hoursLeft}h ${minsLeft}m`;

  const successProbability = total === 0 ? 100
    : Math.max(0, Math.min(100, Math.round(100 - pending * 5 - overdue * 14)));

  const momentumLabel =
    completed >= 5 ? "High"     :
    completed >= 3 ? "Building" :
    completed >= 1 ? "Steady"   : "Starting";

  const momentumColor =
    completed >= 5 ? "text-success"      :
    completed >= 3 ? "text-warning"      :
    "text-muted-foreground";

  const focusColor =
    focusScore >= 70 ? "text-success"    :
    focusScore >= 40 ? "text-warning"    :
    "text-destructive";

  const successColor =
    successProbability >= 70 ? "text-success" :
    successProbability >= 40 ? "text-warning" :
    "text-destructive";

  return { focusScore, timeRemaining, successProbability, momentumLabel, momentumColor, focusColor, successColor };
}

/* ── Priority accent ──────────────────────────────────────────────── */
const priorityAccent: Record<string, string> = {
  critical: "bg-destructive/70",
  high:     "bg-warning/70",
  medium:   "bg-primary/40",
  low:      "bg-[hsl(225,45%,52%)]",
};

/* ── Skeleton ─────────────────────────────────────────────────────── */
function SkeletonRow() {
  return <div className="h-[54px] rounded-xl border border-border shimmer" />;
}

/* ── Main ─────────────────────────────────────────────────────────── */
export default function Home() {
  const { data: mission, isLoading: missionLoading } = useGetDailyMission();
  const { data: summary }  = useGetTaskSummary();
  const { data: todayTasks, isLoading: tasksLoading } = useGetTodayTasks();
  const metrics = useSmartMetrics(summary);

  const missionText = mission?.mission ?? (missionLoading ? "" : "Focus on what moves you forward today.");

  return (
    <AppLayout>
      <div className="space-y-8">

        {/* ── 1. HERO ─────────────────────────────────────────────── */}
        <div className="surface-elevated rounded-2xl px-8 py-9">
          <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-muted-foreground/55 mb-4">
            {format(new Date(), "EEEE, MMMM d, yyyy")}
          </p>

          <h1 className="text-[11px] font-semibold tracking-[0.14em] uppercase text-primary/70 mb-3">
            Today's Mission
          </h1>

          {missionLoading ? (
            <div className="space-y-2 mb-6">
              <div className="h-7 w-3/4 rounded-lg shimmer" />
              <div className="h-7 w-1/2 rounded-lg shimmer" />
            </div>
          ) : (
            <p className="text-[24px] font-normal tracking-tight text-foreground/90 leading-[1.35] max-w-2xl mb-7">
              {missionText}
            </p>
          )}

          <Link
            href="/planner"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-foreground/[0.06] hover:bg-foreground/[0.09] border border-foreground/[0.08] text-[13px] font-semibold text-foreground/80 transition-all duration-150 shadow-sm"
          >
            Open Planner
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* ── 2. AI BRIEFING ──────────────────────────────────────── */}
        {(mission?.recommendation || mission?.motivationalQuote) && (
          <div className="surface rounded-2xl px-7 py-6">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="h-3.5 w-3.5 text-primary/60" strokeWidth={1.75} />
              <p className="text-[10px] font-bold tracking-[0.14em] uppercase text-muted-foreground/60">
                AI Briefing
              </p>
              <span className="ml-auto text-[10px] font-medium text-muted-foreground/40 tracking-wide">
                Gemini
              </span>
            </div>

            {mission.recommendation && (
              <p className="text-[14px] text-foreground/80 leading-relaxed mb-3">
                {mission.recommendation}
              </p>
            )}

            {mission.motivationalQuote && (
              <p className="text-[13px] text-muted-foreground/70 italic border-l-2 border-foreground/10 pl-4 leading-relaxed">
                "{mission.motivationalQuote}"
              </p>
            )}
          </div>
        )}

        {/* ── 3. FOUR SMART CARDS ─────────────────────────────────── */}
        <div className="grid grid-cols-4 gap-3">

          {/* Focus Score */}
          <div className="surface-elevated rounded-xl px-5 py-5">
            <p className="text-[10px] font-bold tracking-[0.12em] uppercase text-muted-foreground/55 mb-3">
              Focus Score
            </p>
            <p className={`text-[28px] font-normal tabular-nums leading-none ${metrics.focusColor}`}>
              {metrics.focusScore}
              <span className="text-[14px] text-muted-foreground/40 ml-0.5">/100</span>
            </p>
            <p className="text-[11px] text-muted-foreground/50 mt-2.5 leading-tight">
              {metrics.focusScore >= 70 ? "On track" : metrics.focusScore >= 40 ? "Room to grow" : "Needs attention"}
            </p>
          </div>

          {/* Time Remaining */}
          <div className="surface-elevated rounded-xl px-5 py-5">
            <p className="text-[10px] font-bold tracking-[0.12em] uppercase text-muted-foreground/55 mb-3">
              Time Remaining
            </p>
            <p className="text-[28px] font-normal tabular-nums leading-none text-foreground/85">
              {metrics.timeRemaining}
            </p>
            <p className="text-[11px] text-muted-foreground/50 mt-2.5 leading-tight">
              Until end of day
            </p>
          </div>

          {/* Success Probability */}
          <div className="surface-elevated rounded-xl px-5 py-5">
            <p className="text-[10px] font-bold tracking-[0.12em] uppercase text-muted-foreground/55 mb-3">
              Success Probability
            </p>
            <p className={`text-[28px] font-normal tabular-nums leading-none ${metrics.successColor}`}>
              {metrics.successProbability}
              <span className="text-[14px] text-muted-foreground/40 ml-0.5">%</span>
            </p>
            <p className="text-[11px] text-muted-foreground/50 mt-2.5 leading-tight">
              Based on pending load
            </p>
          </div>

          {/* Momentum */}
          <div className="surface-elevated rounded-xl px-5 py-5">
            <p className="text-[10px] font-bold tracking-[0.12em] uppercase text-muted-foreground/55 mb-3">
              Momentum
            </p>
            <p className={`text-[28px] font-normal leading-none ${metrics.momentumColor}`}>
              {metrics.momentumLabel}
            </p>
            <p className="text-[11px] text-muted-foreground/50 mt-2.5 leading-tight">
              {summary?.completed ?? 0} completed today
            </p>
          </div>

        </div>

        {/* ── 4. TODAY'S TASKS ────────────────────────────────────── */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[11px] font-bold tracking-[0.12em] uppercase text-foreground/50">
              Today's Tasks
            </h2>
            <Link
              href="/tasks"
              className="flex items-center gap-1 text-[12px] font-semibold text-primary/70 hover:text-primary transition-colors duration-150"
            >
              All tasks
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="space-y-1.5">
            {tasksLoading ? (
              [1, 2, 3].map((i) => <SkeletonRow key={i} />)
            ) : !todayTasks?.length ? (
              <div className="flex flex-col items-center justify-center py-14 rounded-2xl border border-dashed border-border">
                <CheckCircle2 className="h-5 w-5 text-success/50 mb-3" strokeWidth={1.5} />
                <p className="text-[13px] font-medium text-muted-foreground/60">
                  Nothing due today — well done.
                </p>
              </div>
            ) : (
              todayTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center gap-4 rounded-xl surface px-5 py-3.5 hover:border-foreground/20 hover:shadow-sm transition-all duration-150"
                >
                  <div className={`w-[3px] h-4 rounded-full flex-shrink-0 ${
                    priorityAccent[task.priority] ?? "bg-foreground/10"
                  }`} />
                  {task.completed
                    ? <CheckCircle2 className="h-4 w-4 text-success flex-shrink-0" />
                    : <Circle className="h-4 w-4 text-foreground/20 flex-shrink-0" />
                  }
                  <span className={`flex-1 text-[14px] font-medium ${
                    task.completed
                      ? "line-through text-muted-foreground/45"
                      : "text-foreground/85"
                  }`}>
                    {task.title}
                  </span>
                  {task.category && (
                    <span className="text-[11px] text-muted-foreground/45 hidden sm:block">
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
