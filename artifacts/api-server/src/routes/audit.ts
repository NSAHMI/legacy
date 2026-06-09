import { Router } from "express";
import { db } from "@workspace/db";
import { auditLogsTable } from "@workspace/db";
import { eq, and, gte, lte, desc } from "drizzle-orm";
import { logger } from "../lib/logger";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const { startDate, endDate, userId } = req.query as { startDate?: string; endDate?: string; userId?: string };
    let query = db.select().from(auditLogsTable).orderBy(desc(auditLogsTable.createdAt)).$dynamic();
    const conditions = [];
    if (userId) conditions.push(eq(auditLogsTable.userId, parseInt(userId, 10)));
    if (startDate) conditions.push(gte(auditLogsTable.createdAt, new Date(startDate)));
    if (endDate) conditions.push(lte(auditLogsTable.createdAt, new Date(endDate)));
    if (conditions.length > 0) query = query.where(and(...conditions));
    const logs = await query;
    res.json(logs.map(l => ({ ...l, createdAt: l.createdAt.toISOString() })));
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
