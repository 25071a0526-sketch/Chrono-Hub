import { Router, type IRouter } from "express";
import { eq, desc, and, gte, lte, lt } from "drizzle-orm";
import { db, tasksTable } from "@workspace/db";
import {
  ListTasksQueryParams,
  CreateTaskBody,
  GetTaskParams,
  UpdateTaskParams,
  UpdateTaskBody,
  DeleteTaskParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/tasks/summary", async (req, res): Promise<void> => {
  const now = new Date();
  const allTasks = await db.select().from(tasksTable);
  const total = allTasks.length;
  const completed = allTasks.filter((t) => t.completed).length;
  const pending = allTasks.filter((t) => !t.completed).length;
  const overdue = allTasks.filter(
    (t) => !t.completed && t.deadline && new Date(t.deadline) < now
  ).length;
  const critical = allTasks.filter(
    (t) => !t.completed && t.priority === "critical"
  ).length;
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  res.json({ total, completed, pending, overdue, critical, completionRate });
});

router.get("/tasks/today", async (_req, res): Promise<void> => {
  const now = new Date();
  const endOfDay = new Date(now);
  endOfDay.setHours(23, 59, 59, 999);

  const tasks = await db
    .select()
    .from(tasksTable)
    .where(eq(tasksTable.completed, false))
    .orderBy(desc(tasksTable.createdAt));

  const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
  const sorted = tasks.sort((a, b) => {
    const pa = priorityOrder[a.priority as keyof typeof priorityOrder] ?? 3;
    const pb = priorityOrder[b.priority as keyof typeof priorityOrder] ?? 3;
    if (pa !== pb) return pa - pb;
    if (a.deadline && b.deadline) {
      return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
    }
    if (a.deadline) return -1;
    if (b.deadline) return 1;
    return 0;
  });

  res.json(sorted.slice(0, 5));
});

router.get("/tasks/upcoming", async (_req, res): Promise<void> => {
  const now = new Date();
  const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const tasks = await db
    .select()
    .from(tasksTable)
    .where(
      and(
        eq(tasksTable.completed, false),
        gte(tasksTable.deadline, now),
        lte(tasksTable.deadline, in7Days)
      )
    )
    .orderBy(tasksTable.deadline);

  res.json(tasks);
});

router.get("/tasks", async (req, res): Promise<void> => {
  const parsed = ListTasksQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  let query = db.select().from(tasksTable).$dynamic();

  const conditions = [];
  if (parsed.data.priority) {
    conditions.push(eq(tasksTable.priority, parsed.data.priority));
  }
  if (parsed.data.completed !== undefined) {
    conditions.push(eq(tasksTable.completed, parsed.data.completed));
  }

  if (conditions.length > 0) {
    query = query.where(and(...conditions));
  }

  const tasks = await query.orderBy(desc(tasksTable.createdAt));
  res.json(tasks);
});

router.post("/tasks", async (req, res): Promise<void> => {
  const parsed = CreateTaskBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { deadline, ...rest } = parsed.data;
  const [task] = await db
    .insert(tasksTable)
    .values({
      ...rest,
      deadline: deadline ? new Date(deadline) : undefined,
    })
    .returning();

  res.status(201).json(task);
});

router.get("/tasks/:id", async (req, res): Promise<void> => {
  const params = GetTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [task] = await db
    .select()
    .from(tasksTable)
    .where(eq(tasksTable.id, params.data.id));

  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }

  res.json(task);
});

router.patch("/tasks/:id", async (req, res): Promise<void> => {
  const params = UpdateTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateTaskBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { deadline, completed, ...rest } = parsed.data;
  const updateData: Record<string, unknown> = { ...rest };

  if (deadline !== undefined) {
    updateData.deadline = deadline ? new Date(deadline) : null;
  }
  if (completed !== undefined) {
    updateData.completed = completed;
    updateData.completedAt = completed ? new Date() : null;
  }

  const [task] = await db
    .update(tasksTable)
    .set(updateData)
    .where(eq(tasksTable.id, params.data.id))
    .returning();

  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }

  res.json(task);
});

router.delete("/tasks/:id", async (req, res): Promise<void> => {
  const params = DeleteTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [task] = await db
    .delete(tasksTable)
    .where(eq(tasksTable.id, params.data.id))
    .returning();

  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
