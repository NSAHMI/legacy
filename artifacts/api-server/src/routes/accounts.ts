import { Router } from "express";
import { db } from "@workspace/db";
import { accountsTable, ledgerTransactionsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { logger } from "../lib/logger";

const router = Router();

router.get("/", async (_req, res) => {
  try {
    const accounts = await db.select().from(accountsTable).orderBy(accountsTable.code);

    // Calculate balance for each account from ledger
    const result = await Promise.all(accounts.map(async (a) => {
      const [bal] = await db
        .select({ balance: sql<number>`coalesce(sum(debit::numeric - credit::numeric), 0)` })
        .from(ledgerTransactionsTable)
        .where(eq(ledgerTransactionsTable.accountId, a.id));
      return {
        ...a,
        balance: Number(bal?.balance ?? 0),
        createdAt: a.createdAt.toISOString(),
      };
    }));

    res.json(result);
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { code, name, type, description } = req.body;
    const [account] = await db.insert(accountsTable).values({ code, name, type, description: description || null }).returning();
    res.status(201).json({ ...account, balance: 0, createdAt: account.createdAt.toISOString() });
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [account] = await db.select().from(accountsTable).where(eq(accountsTable.id, id));
    if (!account) { res.status(404).json({ error: "Not found" }); return; }
    const [bal] = await db
      .select({ balance: sql<number>`coalesce(sum(debit::numeric - credit::numeric), 0)` })
      .from(ledgerTransactionsTable)
      .where(eq(ledgerTransactionsTable.accountId, id));
    res.json({ ...account, balance: Number(bal?.balance ?? 0), createdAt: account.createdAt.toISOString() });
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { code, name, type, description, isActive } = req.body;
    const update: Record<string, unknown> = {};
    if (code !== undefined) update.code = code;
    if (name !== undefined) update.name = name;
    if (type !== undefined) update.type = type;
    if (description !== undefined) update.description = description;
    if (isActive !== undefined) update.isActive = isActive;
    const [account] = await db.update(accountsTable).set(update).where(eq(accountsTable.id, id)).returning();
    if (!account) { res.status(404).json({ error: "Not found" }); return; }
    res.json({ ...account, balance: 0, createdAt: account.createdAt.toISOString() });
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
