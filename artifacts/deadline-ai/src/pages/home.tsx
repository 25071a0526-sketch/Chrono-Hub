import { AppLayout } from "@/components/layout/app-layout";
import {
  useGetDailyMission,
  useGetTaskSummary,
  useGetTodayTasks,
  type TaskSummary,
} from "@workspace/api-client-react";
import { format, formatDistanceToNowStrict } from "date-fns";
import {
  CheckCircle2, Circle, Clock, ArrowRight,
  Zap, Target, TrendingUp, Timer,
} from "lucide-react";
import { Link } from "wouter";

/* ─── Time-based greeting ──────────────────────────────────────────── */
function greeting() {
  const h = new Date().getHours();
  if (h >= 5  && h < 12) return "Good Morning";
  if (h >= 12 && h < 17) return "Good Afternoon";
  if (h >= 17 && h < 21) return "Good Evening";
  return "Working Late";
}

/* ─── Time until midnight ──────────────────────────────────────────── */
function timeRemaining() {
  const now = new Date();
  const eod = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
  const ms  = eod.getTime() - now.getTime();
  const h   = Math.floor(ms / 3_600_000);
  const m   = Math.floor((ms % 3_600_000) / 60_000);
  return `${h}h ${m}m`;
}

/* ─── Derived smart metrics ────────────────────────────────────────── */
function useSmartMetrics(summary: TaskSummary | undefined) {
  const total     = summary?.total      ?? 0;
  const completed = summary?.completed  ?? 0;
  const overdue   = summary?.overdue    ?? 0;
  const pending   = summary?.pending    ?? 0;

  const focusScore = total > 0
    ? Math.max(0, Math.min(100, Math.round((completed / total) * 100 - overdue * 8)))
    : 0;

  const completionProbability = total === 0 ? 100
    : Math.max(0, Math.min(100, Math.round(100 - pending * 5 - overdue * 14)));

  const riskLevel =
    overdue >= 3 ? "High"   :
    overdue >= 1 ? "Medium" : "Low";

  const riskColor =
    overdue >= 3 ? "text-destructive" :
    overdue >= 1 ? "text-warning"     : "text-success";

  const focusColor =
    focusScore >= 70 ? "text-success" :
    focusScore >= 40 ? "text-warning" : "text-destructive";

  const probabilityColor =
    completionProbability >= 70 ? "text-success" :
    completionProbability >= 40 ? "text-warning" : "text-destructive";

  const momentumLabel =
    completed >= 5 ? "High"     :
    completed >= 3 ? "Building" :
    completed >= 1 ? "Steady"   : "Starting";

  const momentumColor =
    completed >= 5 ? "text-success" :
    completed >= 3 ? "text-warning" :
    "text-foreground/60";

  return {
    focusScore, completionProbability, riskLevel, riskColor,
    focusColor, probabilityColor, momentumLabel, momentumColor,
    completed,
  };
}

/* ─── Priority bar ─────────────────────────────────────────────────── */
const priorityBar: Record<string, string> = {
  critical: "bg-destructive/70",
  high:     "bg-warning/70",
  medium:   "bg-primary/40",
  low:      "bg-[hsl(225,45%,52%)]",
};

/* ─── Skeleton ─────────────────────────────────────────────────────── */
function Skel({ className }: { className: string }) {
  return <div className={`rounded-xl shimmer ${className}`} />;
}

/* ═══════════════════════════════════════════════════════════════════ */
export default function Home() {
  const { data: mission, isLoading: missionLoading } = useGetDailyMission();
  const { data: summary }                            = useGetTaskSummary();
  const { data: todayTasks, isLoading: tasksLoading } = useGetTodayTasks();
  const metrics = useSmartMetrics(summary);

  const remaining = timeRemaining();

  return (
    <AppLayout>
      <div className="space-y-4">

        {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
            1. HERO
           ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
        <div className="surface-elevated rounded-2xl px-10 py-10">
          <div className="flex items-start justify-between gap-6">

            {/* Left — primary content */}
            <div className="flex-1 min-w-0">
              <p className="text-[12px] font-semibold tracking-[0.18em] uppercase text-muted-foreground/50 mb-5">
                {format(new Date(), "EEEE, MMMM d, yyyy")}
              </p>

              <h1 className="text-[36px] font-semibold tracking-tight text-foreground leading-none mb-2">
                {greeting()}
              </h1>

              <p className="text-[12px] font-bold tracking-[0.14em] uppercase text-primary/60 mb-4">
                Today's Mission
              </p>

              {missionLoading ? (
                <div className="space-y-2 mb-6">
                  <Skel className="h-8 w-3/4 border border-border" />
                  <Skel className="h-8 w-1/2 border border-border" />
                </div>
              ) : (
                <p className="text-[22px] font-normal tracking-tight text-foreground/80 leading-[1.4] max-w-xl mb-6">
                  {mission?.mission ?? "Focus on what moves you forward today."}
                </p>
              )}

              {/* Top task */}
              {mission?.topTask && (
                <div className="flex items-center gap-2.5 mb-8">
                  <Target className="h-3.5 w-3.5 text-muted-foreground/40 flex-shrink-0" strokeWidth={1.75} />
                  <span className="text-[12px] font-semibold text-muted-foreground/55 uppercase tracking-[0.1em]">
                    Priority:
                  </span>
                  <span className="text-[13px] font-medium text-foreground/75 truncate">
                    {mission.topTask}
                  </span>
                </div>
              )}

              {/* CTA */}
              <Link
                href="/planner"
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl bg-foreground text-background text-[13px] font-semibold tracking-tight transition-all duration-150 hover:opacity-85 shadow-sm"
              >
                <Zap className="h-3.5 w-3.5" strokeWidth={2} />
                Start Focus Session
              </Link>
            </div>

            {/* Right — time remaining */}
            <div className="flex-shrink-0 text-right pt-1">
              <p className="text-[10px] font-bold tracking-[0.14em] uppercase text-muted-foreground/45 mb-2">
                Remaining today
              </p>
              <p className="text-[38px] font-light tabular-nums tracking-tight text-foreground/80 leading-none">
                {remaining}
              </p>
            </div>

          </div>
        </div>

        {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
            2. AI BRIEFING
           ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
        <div className="surface rounded-2xl px-8 py-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <div className="w-[6px] h-[6px] rounded-full bg-primary/50" />
              <span className="text-[11px] font-bold tracking-[0.15em] uppercase text-foreground/55">
                AI Briefing
              </span>
            </div>
            <span className="text-[10px] font-semibold tracking-widest uppercase text-muted-foreground/35">
              Gemini
            </span>
          </div>

          <div className="grid grid-cols-[1fr_auto] gap-8">

            {/* Left — recommendation + insight */}
            <div className="min-w-0">
              {missionLoading ? (
                <div className="space-y-2">
                  <Skel className="h-4 w-full border border-border" />
                  <Skel className="h-4 w-3/4 border border-border" />
                </div>
              ) : (
                <>
                  <p className="text-[14px] text-foreground/80 leading-relaxed mb-4">
                    {mission?.recommendation ?? "Prioritise your highest-impact task and protect your focus time."}
                  </p>
                  {mission?.motivationalQuote && (
                    <p className="text-[12px] text-muted-foreground/60 italic border-l-2 border-foreground/10 pl-3.5 leading-relaxed">
                      "{mission.motivationalQuote}"
                    </p>
                  )}
                </>
              )}
            </div>

            {/* Right — metrics grid */}
            <div className="flex-shrink-0 grid grid-cols-2 gap-x-10 gap-y-4 content-start">
              {[
                {
                  label: "Success Probability",
                  value: `${metrics.completionProbability}%`,
                  color: metrics.probabilityColor,
                },
                {
                  label: "Risk Level",
                  value: metrics.riskLevel,
                  color: metrics.riskColor,
                },
                {
                  label: "Best Focus Window",
                  value: mission?.focusTime ?? "Morning",
                  color: "text-foreground/75",
                },
                {
                  label: "Tasks Remaining",
                  value: String(summary?.pending ?? "—"),
                  color: "text-foreground/75",
                },
              ].map((m) => (
                <div key={m.label}>
                  <p className="text-[10px] font-bold tracking-[0.12em] uppercase text-muted-foreground/45 mb-1">
                    {m.label}
                  </p>
                  <p className={`text-[16px] font-semibold leading-none ${m.color}`}>
                    {m.value}
                  </p>
                </div>
              ))}
            </div>

          </div>
        </div>

        {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
            3. FOUR SMART CARDS
           ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
        <div className="grid grid-cols-4 gap-3">

          {/* Focus Score */}
          <div className="surface-elevated rounded-xl px-5 py-5 transition-all duration-200 hover:shadow-md">
            <div className="flex items-center gap-2 mb-4">
              <Target className="h-3 w-3 text-muted-foreground/35" strokeWidth={1.75} />
              <p className="text-[10px] font-bold tracking-[0.12em] uppercase text-muted-foreground/50">
                Focus Score
              </p>
            </div>
            <p className={`text-[30px] font-light tabular-nums leading-none ${metrics.focusColor}`}>
              {metrics.focusScore}
              <span className="text-[14px] text-muted-foreground/35 ml-1">/100</span>
            </p>
            <p className="text-[11px] text-muted-foreground/45 mt-2.5">
              {metrics.focusScore >= 70 ? "On track" : metrics.focusScore >= 40 ? "Room to grow" : "Needs attention"}
            </p>
          </div>

          {/* Time Remaining */}
          <div className="surface-elevated rounded-xl px-5 py-5 transition-all duration-200 hover:shadow-md">
            <div className="flex items-center gap-2 mb-4">
              <Timer className="h-3 w-3 text-muted-foreground/35" strokeWidth={1.75} />
              <p className="text-[10px] font-bold tracking-[0.12em] uppercase text-muted-foreground/50">
                Time Remaining
              </p>
            </div>
            <p className="text-[30px] font-light tabular-nums leading-none text-foreground/80">
              {remaining}
            </p>
            <p className="text-[11px] text-muted-foreground/45 mt-2.5">
              Until end of day
            </p>
          </div>

          {/* Completion Probability */}
          <div className="surface-elevated rounded-xl px-5 py-5 transition-all duration-200 hover:shadow-md">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="h-3 w-3 text-muted-foreground/35" strokeWidth={1.75} />
              <p className="text-[10px] font-bold tracking-[0.12em] uppercase text-muted-foreground/50">
                Completion Prob.
              </p>
            </div>
            <p className={`text-[30px] font-light tabular-nums leading-none ${metrics.probabilityColor}`}>
              {metrics.completionProbability}
              <span className="text-[14px] text-muted-foreground/35 ml-0.5">%</span>
            </p>
            <p className="text-[11px] text-muted-foreground/45 mt-2.5">
              Based on workload
            </p>
          </div>

          {/* Momentum */}
          <div className="surface-elevated rounded-xl px-5 py-5 transition-all duration-200 hover:shadow-md">
            <div className="flex items-center gap-2 mb-4">
              <Zap className="h-3 w-3 text-muted-foreground/35" strokeWidth={1.75} />
              <p className="text-[10px] font-bold tracking-[0.12em] uppercase text-muted-foreground/50">
                Momentum
              </p>
            </div>
            <p className={`text-[30px] font-light leading-none ${metrics.momentumColor}`}>
              {metrics.momentumLabel}
            </p>
            <p className="text-[11px] text-muted-foreground/45 mt-2.5">
              {metrics.completed} completed today
            </p>
          </div>

        </div>

        {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
            4. TODAY'S TASKS
           ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[11px] font-bold tracking-[0.14em] uppercase text-foreground/40">
              Today's Tasks
            </h2>
            <Link
              href="/tasks"
              className="flex items-center gap-1 text-[11px] font-semibold text-primary/60 hover:text-primary/80 transition-colors duration-150"
            >
              All tasks
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="space-y-1">
            {tasksLoading ? (
              [1, 2, 3].map((i) => <Skel key={i} className="h-[52px] border border-border" />)
            ) : !todayTasks?.length ? (
              <div className="flex flex-col items-center justify-center py-10 rounded-xl border border-dashed border-border">
                <CheckCircle2 className="h-4 w-4 text-success/40 mb-2" strokeWidth={1.5} />
                <p className="text-[13px] text-muted-foreground/50 font-medium">
                  Nothing due today — well done.
                </p>
              </div>
            ) : (
              todayTasks.slice(0, 5).map((task) => (
                <div
                  key={task.id}
                  className="group flex items-center gap-4 rounded-xl surface px-5 py-3 hover:border-foreground/20 hover:shadow-sm transition-all duration-150"
                >
                  <div className={`w-[2px] h-3.5 rounded-full flex-shrink-0 ${
                    priorityBar[task.priority] ?? "bg-foreground/10"
                  }`} />
                  {task.completed
                    ? <CheckCircle2 className="h-[15px] w-[15px] text-success flex-shrink-0" />
                    : <Circle className="h-[15px] w-[15px] text-foreground/15 flex-shrink-0" />
                  }
                  <span className={`flex-1 text-[13px] font-medium ${
                    task.completed
                      ? "line-through text-muted-foreground/40"
                      : "text-foreground/80"
                  }`}>
                    {task.title}
                  </span>
                  {task.category && (
                    <span className="text-[11px] text-muted-foreground/40 hidden sm:block">
                      {task.category}
                    </span>
                  )}
                  {task.deadline && (
                    <span className="flex items-center gap-1 text-[11px] text-muted-foreground/45 flex-shrink-0">
                      <Clock className="h-[11px] w-[11px]" />
                      {format(new Date(task.deadline), "h:mm a")}
                    </span>
                  )}
                </div>
              ))
            )}
            {(todayTasks?.length ?? 0) > 5 && (
              <div className="pt-1 text-center">
                <Link
                  href="/tasks"
                  className="text-[11px] text-muted-foreground/45 hover:text-foreground/60 font-medium transition-colors duration-150"
                >
                  +{(todayTasks?.length ?? 0) - 5} more tasks
                </Link>
              </div>
            )}
          </div>
        </div>

      </div>
    </AppLayout>
  );
}
