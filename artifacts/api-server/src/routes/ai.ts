import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, tasksTable } from "@workspace/db";
import { AnalyzeTaskParams } from "@workspace/api-zod";
import { ai } from "@workspace/integrations-gemini-ai";

const router: IRouter = Router();

function buildTaskContext(tasks: typeof tasksTable.$inferSelect[]) {
  return tasks
    .map(
      (t) =>
        `- "${t.title}" [priority: ${t.priority}, deadline: ${t.deadline ? new Date(t.deadline).toLocaleDateString() : "none"}, estimated: ${t.estimatedHours ?? "?"}h, completed: ${t.completed}]`
    )
    .join("\n");
}

/** Returns true when the error is a Gemini quota / rate-limit / service error */
function isGeminiTransient(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes("429") ||
    msg.includes("503") ||
    msg.includes("RESOURCE_EXHAUSTED") ||
    msg.includes("quota") ||
    msg.includes("unavailable")
  );
}

/* ── /ai/analyze/:taskId ─────────────────────────────────────────── */
router.get("/ai/analyze/:taskId", async (req, res): Promise<void> => {
  const params = AnalyzeTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [task] = await db
    .select()
    .from(tasksTable)
    .where(eq(tasksTable.id, params.data.taskId));

  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }

  const now = new Date();
  const deadline = task.deadline ? new Date(task.deadline) : null;
  const hoursUntilDeadline = deadline
    ? Math.round((deadline.getTime() - now.getTime()) / (1000 * 60 * 60))
    : null;

  const prompt = `You are an AI productivity analyst. Analyze this task and respond ONLY with valid JSON.

Task: "${task.title}"
Description: ${task.description || "None"}
Priority: ${task.priority}
Deadline: ${deadline ? deadline.toLocaleString() : "No deadline"}
Hours until deadline: ${hoursUntilDeadline !== null ? hoursUntilDeadline : "N/A"}
Estimated hours: ${task.estimatedHours ?? "Unknown"}
Category: ${task.category || "Uncategorized"}

Respond with this exact JSON structure:
{
  "priorityScore": <integer 1-100>,
  "urgency": <"low"|"medium"|"high"|"critical">,
  "difficulty": <"easy"|"moderate"|"hard"|"very hard">,
  "estimatedTime": <string like "2 hours" or "45 minutes">,
  "completionProbability": <integer 0-100>,
  "riskLevel": <"low"|"medium"|"high"|"critical">,
  "recommendedStartTime": <string like "now" or "in 2 hours" or "tomorrow morning">,
  "actionSteps": [<3 specific actionable steps as strings>],
  "motivationalInsight": <one concise motivational sentence, max 20 words>,
  "explanation": <one paragraph explanation of your analysis, max 50 words>
}`;

  let analysis: Record<string, unknown>;
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: { maxOutputTokens: 2048, responseMimeType: "application/json" },
    });
    const text = response.text ?? "{}";
    try {
      analysis = JSON.parse(text);
    } catch {
      analysis = {};
    }
  } catch (err) {
    req.log.warn({ err }, "Gemini unavailable for task analysis — returning defaults");
    // Return a sensible default so the frontend never sees a non-200
    const priorityScores: Record<string, number> = { critical: 90, high: 70, medium: 50, low: 30 };
    const defaultScore = priorityScores[task.priority] ?? 50;
    const isOverdue = deadline && deadline < now;
    analysis = {
      priorityScore: defaultScore,
      urgency: task.priority,
      difficulty: "moderate",
      estimatedTime: task.estimatedHours ? `${task.estimatedHours} hours` : "unknown",
      completionProbability: isOverdue ? 45 : 75,
      riskLevel: isOverdue ? "high" : task.priority === "critical" ? "high" : "medium",
      recommendedStartTime: "now",
      actionSteps: [
        "Break the task into smaller, manageable steps",
        "Set a 25-minute focused work session to start",
        "Review progress and adjust approach as needed",
      ],
      motivationalInsight: "Every step forward, no matter how small, builds momentum.",
      explanation:
        "AI analysis is temporarily unavailable. This is a default assessment based on task priority and deadline.",
    };
  }

  res.json({ taskId: task.id, ...analysis });
});

/* ── /ai/daily-mission ───────────────────────────────────────────── */
router.get("/ai/daily-mission", async (req, res): Promise<void> => {
  const tasks = await db
    .select()
    .from(tasksTable)
    .where(eq(tasksTable.completed, false));

  const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
  const sorted = [...tasks].sort((a, b) => {
    const pa = priorityOrder[a.priority as keyof typeof priorityOrder] ?? 3;
    const pb = priorityOrder[b.priority as keyof typeof priorityOrder] ?? 3;
    return pa - pb;
  });

  const topTask = sorted[0];
  const taskContext = buildTaskContext(sorted.slice(0, 10));

  const prompt = `You are an AI productivity coach. Generate a daily mission briefing. Respond ONLY with valid JSON.

Current date: ${new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
Pending tasks:
${taskContext || "No pending tasks"}

Respond with this exact JSON structure:
{
  "mission": <one powerful sentence describing today's primary objective, max 25 words>,
  "topTask": ${topTask ? `"${topTask.title}"` : "null"},
  "recommendation": <one specific actionable recommendation for today, max 30 words>,
  "focusTime": <recommended deep work session like "90 minutes" or "2 hours">,
  "motivationalQuote": <a short motivational quote or insight, max 20 words>
}`;

  let mission: Record<string, unknown>;
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: { maxOutputTokens: 1024, responseMimeType: "application/json" },
    });
    const text = response.text ?? "{}";
    try {
      mission = JSON.parse(text);
    } catch {
      mission = {};
    }
  } catch (err) {
    req.log.warn({ err: isGeminiTransient(err) ? "quota/rate-limit" : err }, "Gemini unavailable for daily mission — returning defaults");
    mission = {
      mission: topTask
        ? `Focus on "${topTask.title}" and move your most important work forward today.`
        : "Focus on your highest-priority tasks and make meaningful progress today.",
      topTask: topTask?.title ?? null,
      recommendation: topTask
        ? `Start with "${topTask.title}" — your highest-priority item. Block focused time now.`
        : "Prioritise the most impactful task first and protect your focus time.",
      focusTime: "90 minutes",
      motivationalQuote: "Progress, not perfection. One step at a time.",
    };
  }

  res.json(mission);
});

/* ── /ai/insights ────────────────────────────────────────────────── */
router.get("/ai/insights", async (req, res): Promise<void> => {
  const allTasks = await db.select().from(tasksTable);
  const completed = allTasks.filter((t) => t.completed);
  const pending = allTasks.filter((t) => !t.completed);

  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const completedThisWeek = completed.filter(
    (t) => t.completedAt && new Date(t.completedAt) >= weekAgo
  ).length;

  const taskContext = buildTaskContext(allTasks.slice(0, 15));

  const prompt = `You are an AI productivity analyst. Generate productivity insights. Respond ONLY with valid JSON.

Total tasks: ${allTasks.length}
Completed tasks: ${completed.length}
Pending tasks: ${pending.length}
Completed this week: ${completedThisWeek}
Tasks:
${taskContext || "No tasks"}

Respond with this exact JSON structure:
{
  "productivityScore": <integer 0-100 based on completion rate and task management>,
  "weeklyTrend": <"improving"|"stable"|"declining">,
  "completedThisWeek": ${completedThisWeek},
  "averageCompletionTime": <estimated string like "2.5 days" or "unknown">,
  "consistency": <"excellent"|"good"|"fair"|"poor">,
  "suggestions": [<3 specific actionable improvement suggestions as strings>],
  "aiSummary": <one paragraph summary of productivity patterns, max 60 words>
}`;

  let insights: Record<string, unknown>;
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: { maxOutputTokens: 1024, responseMimeType: "application/json" },
    });
    const text = response.text ?? "{}";
    try {
      insights = JSON.parse(text);
    } catch {
      insights = {};
    }
  } catch (err) {
    req.log.warn({ err: isGeminiTransient(err) ? "quota/rate-limit" : err }, "Gemini unavailable for insights — returning defaults");
    const total = allTasks.length;
    const completionRate = total > 0 ? Math.round((completed.length / total) * 100) : 0;
    const trend = completionRate >= 70 ? "improving" : completionRate >= 40 ? "stable" : "declining";
    const consistency = completionRate >= 75 ? "good" : completionRate >= 50 ? "fair" : "poor";
    insights = {
      productivityScore: completionRate,
      weeklyTrend: trend,
      completedThisWeek,
      averageCompletionTime: "unknown",
      consistency,
      suggestions: [
        "Break large tasks into smaller, time-boxed chunks to improve completion rate",
        "Review and prioritise your task list every morning to stay on track",
        "Mark tasks complete promptly to maintain an accurate picture of progress",
      ],
      aiSummary:
        `You have completed ${completed.length} of ${total} tasks (${completionRate}% completion rate). ` +
        "Keep working through your list in priority order to build momentum.",
    };
  }

  res.json(insights);
});

export default router;
