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

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    config: {
      maxOutputTokens: 8192,
      responseMimeType: "application/json",
    },
  });

  const text = response.text ?? "{}";
  let analysis;
  try {
    analysis = JSON.parse(text);
  } catch {
    res.status(500).json({ error: "Failed to parse AI response" });
    return;
  }

  res.json({ taskId: task.id, ...analysis });
});

router.get("/ai/daily-mission", async (_req, res): Promise<void> => {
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

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    config: {
      maxOutputTokens: 8192,
      responseMimeType: "application/json",
    },
  });

  const text = response.text ?? "{}";
  let mission;
  try {
    mission = JSON.parse(text);
  } catch {
    res.status(500).json({ error: "Failed to parse AI response" });
    return;
  }

  res.json(mission);
});

router.get("/ai/insights", async (_req, res): Promise<void> => {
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

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    config: {
      maxOutputTokens: 8192,
      responseMimeType: "application/json",
    },
  });

  const text = response.text ?? "{}";
  let insights;
  try {
    insights = JSON.parse(text);
  } catch {
    res.status(500).json({ error: "Failed to parse AI response" });
    return;
  }

  res.json(insights);
});

export default router;
