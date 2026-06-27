import { useState } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import {
  useListTasks,
  useAnalyzeTask,
  getAnalyzeTaskQueryKey,
} from "@workspace/api-client-react";
import { Brain, Loader2, ChevronRight, Clock, ListChecks, AlertCircle } from "lucide-react";
import { Progress } from "@/components/ui/progress";

const priorityDot: Record<string, string> = {
  critical: "bg-destructive/80",
  high:     "bg-warning/80",
  medium:   "bg-primary/50",
  low:      "bg-[hsl(225,45%,52%)]",
};

const urgencyColor: Record<string, string> = {
  low:      "text-muted-foreground",
  medium:   "text-warning",
  high:     "text-destructive",
  critical: "text-destructive",
};

const riskColor: Record<string, string> = {
  low:      "text-success",
  medium:   "text-warning",
  high:     "text-destructive",
  critical: "text-destructive",
};

export default function Analysis() {
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const { data: tasks, isLoading: loadingTasks } = useListTasks({ completed: false });

  const { data: analysis, isLoading: loadingAnalysis, isError, error } = useAnalyzeTask(
    selectedTaskId!,
    {
      query: {
        enabled: !!selectedTaskId,
        queryKey: getAnalyzeTaskQueryKey(selectedTaskId!),
        retry: 1,
      },
    }
  );

  const selectedTask = tasks?.find((t) => t.id === selectedTaskId);

  const errorMsg = (() => {
    if (!isError) return null;
    const msg = (error as { message?: string })?.message ?? "";
    if (msg.includes("429") || msg.includes("quota") || msg.includes("RESOURCE_EXHAUSTED"))
      return "Gemini daily quota reached. Please try again in a few minutes.";
    if (msg.includes("503") || msg.includes("unavailable"))
      return "Gemini is temporarily unavailable. Please retry shortly.";
    return "Analysis failed. Please select the task again to retry.";
  })();

  return (
    <AppLayout>
      <div className="space-y-6">

        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/60 mb-2">
            AI-powered
          </p>
          <h1 className="text-[26px] font-medium tracking-tight text-foreground">Analysis</h1>
          <p className="text-[13px] text-muted-foreground mt-1.5 leading-relaxed">
            Select a task for an intelligent breakdown by Gemini
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-5">

          {/* Task list */}
          <div className="lg:col-span-2">
            <div className="surface-elevated rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-border/60">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground/60">
                  Pending tasks
                </p>
              </div>
              {loadingTasks ? (
                <div className="p-3 space-y-1.5">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-9 rounded-lg shimmer" />
                  ))}
                </div>
              ) : !tasks?.length ? (
                <div className="flex items-center justify-center py-10 px-4">
                  <p className="text-[13px] text-muted-foreground/60">No pending tasks</p>
                </div>
              ) : (
                <div className="divide-y divide-border/50">
                  {tasks.map((task) => {
                    const isSelected = selectedTaskId === task.id;
                    return (
                      <button
                        key={task.id}
                        onClick={() => setSelectedTaskId(task.id)}
                        className={`w-full text-left px-4 py-3 flex items-center gap-3 transition-colors duration-150 ${
                          isSelected ? "bg-foreground/[0.05]" : "hover:bg-foreground/[0.03]"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                            priorityDot[task.priority] ?? "bg-muted-foreground/30"
                          }`}
                        />
                        <span className={`flex-1 text-[13px] truncate ${
                          isSelected ? "text-foreground font-semibold" : "text-foreground/70"
                        }`}>
                          {task.title}
                        </span>
                        <ChevronRight className={`h-3.5 w-3.5 flex-shrink-0 ${
                          isSelected ? "text-foreground/40" : "text-border"
                        }`} />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Analysis panel */}
          <div className="lg:col-span-3">
            {!selectedTaskId ? (
              <div className="flex flex-col items-center justify-center h-72 rounded-xl border border-dashed border-border">
                <Brain className="h-8 w-8 text-muted-foreground/20 mb-4" strokeWidth={1.25} />
                <p className="text-[13px] font-semibold text-muted-foreground/60">Select a task to analyse</p>
                <p className="text-[12px] text-muted-foreground/45 mt-1.5 text-center max-w-[220px] leading-relaxed">
                  Gemini assesses urgency, risk, and concrete next steps
                </p>
              </div>
            ) : loadingAnalysis ? (
              <div className="flex flex-col items-center justify-center h-72 rounded-xl surface-elevated">
                <Loader2 className="h-4 w-4 animate-spin text-foreground/30 mb-3" />
                <p className="text-[13px] text-muted-foreground/60">Analysing with Gemini...</p>
              </div>
            ) : isError ? (
              <div className="flex flex-col items-center justify-center h-72 rounded-xl border border-destructive/20 bg-destructive/[0.03]">
                <AlertCircle className="h-6 w-6 text-destructive/50 mb-3" strokeWidth={1.5} />
                <p className="text-[13px] font-semibold text-foreground/80 mb-1.5">Analysis unavailable</p>
                <p className="text-[12px] text-muted-foreground/70 text-center max-w-[260px] leading-relaxed">
                  {errorMsg}
                </p>
                <button
                  onClick={() => setSelectedTaskId(null)}
                  className="mt-5 text-[11px] text-primary/70 hover:text-primary font-semibold tracking-wide transition-colors"
                >
                  Dismiss
                </button>
              </div>
            ) : analysis ? (
              <div className="space-y-2.5">

                <div className="surface-elevated rounded-xl p-5">
                  <h2 className="text-[14px] font-semibold tracking-tight mb-2 text-foreground">
                    {selectedTask?.title}
                  </h2>
                  <p className="text-[13px] text-muted-foreground leading-relaxed">
                    {analysis.explanation}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { label: "Priority score",  value: String(analysis.priorityScore),       bar: analysis.priorityScore, sub: null,                         vc: undefined },
                    { label: "Completion odds", value: `${analysis.completionProbability}%`, bar: analysis.completionProbability, sub: null,                  vc: undefined },
                    { label: "Urgency",         value: analysis.urgency,                      bar: null, sub: `${analysis.difficulty} difficulty`,             vc: urgencyColor[analysis.urgency] },
                    { label: "Risk",            value: analysis.riskLevel,                    bar: null, sub: analysis.estimatedTime,                          vc: riskColor[analysis.riskLevel] },
                  ].map((m) => (
                    <div key={m.label} className="surface-elevated rounded-xl p-4">
                      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground/60 mb-3">{m.label}</p>
                      <p className={`text-[19px] font-normal capitalize leading-none ${m.vc ?? "text-foreground"}`}>
                        {m.value}
                      </p>
                      {m.bar != null && <Progress value={m.bar} className="h-px mt-3 opacity-30" />}
                      {m.sub && <p className="text-[11px] text-muted-foreground/50 mt-2 capitalize">{m.sub}</p>}
                    </div>
                  ))}
                </div>

                <div className="surface-elevated rounded-xl px-4 py-3.5 flex items-center gap-3">
                  <Clock className="h-3.5 w-3.5 text-muted-foreground/40 flex-shrink-0" strokeWidth={1.75} />
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground/50">Recommended start</p>
                    <p className="text-[13px] font-semibold capitalize mt-0.5 text-foreground">{analysis.recommendedStartTime}</p>
                  </div>
                </div>

                <div className="surface-elevated rounded-xl p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <ListChecks className="h-3.5 w-3.5 text-muted-foreground/40" strokeWidth={1.75} />
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground/60">Action steps</p>
                  </div>
                  <ol className="space-y-3">
                    {analysis.actionSteps.map((step: string, i: number) => (
                      <li key={i} className="flex gap-3.5">
                        <span className="flex-shrink-0 w-[18px] h-[18px] rounded-full border border-border text-[10px] text-muted-foreground/50 flex items-center justify-center font-semibold mt-[1px]">
                          {i + 1}
                        </span>
                        <span className="text-[13px] text-muted-foreground leading-relaxed">{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="surface-elevated rounded-xl px-5 py-4">
                  <p className="text-[13px] text-muted-foreground/70 italic leading-relaxed">
                    "{analysis.motivationalInsight}"
                  </p>
                </div>

              </div>
            ) : null}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
