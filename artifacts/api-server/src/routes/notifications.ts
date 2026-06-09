import { Router } from "express";
import { db } from "@workspace/db";
import { notificationsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { logger } from "../lib/logger";

const router = Router();

router.get("/", async (_req, res) => {
  try {
    const notifications = await db.select().from(notificationsTable).orderBy(desc(notificationsTable.createdAt));
    res.json(notifications.map(n => ({
      ...n,
      createdAt: n.createdAt.toISOString(),
    })));
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.patch("/:id/read", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [notification] = await db
      .update(notificationsTable)
      .set({ isRead: true })
      .where(eq(notificationsTable.id, id))
      .returning();
    if (!notification) { res.status(404).json({ error: "Not found" }); return; }
    res.json({ ...notification, createdAt: notification.createdAt.toISOString() });
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
