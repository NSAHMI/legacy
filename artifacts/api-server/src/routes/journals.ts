import { Router } from "express";
import { db } from "@workspace/db";
import { journalEntriesTable, journalLinesTable, ledgerTransactionsTable, accountsTable } from "@workspace/db";
import { eq, and, gte, lte, desc, sql } from "drizzle-orm";
import { logger } from "../lib/logger";

const router = Router();

async function getNextJournalNumber(): Promise<string> {
  const [row] = await db.select({ count: sql<number>`count(*)` }).from(journalEntriesTable);
  const num = (Number(row?.count ?? 0) + 1).toString().padStart(4, "0");
  return `JE-${num}`;
}

router.get("/", async (req, res) => {
  try {
    const { startDate, endDate } = req.query as { startDate?: string; endDate?: string };
    let query = db.select().from(journalEntriesTable).orderBy(desc(journalEntriesTable.createdAt)).$dynamic();
    const conditions = [];
    if (startDate) conditions.push(gte(journalEntriesTable.date, startDate));
    if (endDate) conditions.push(lte(journalEntriesTable.date, endDate));
    if (conditions.length > 0) query = query.where(and(...conditions));
    const entries = await query;
    res.json(entries.map(e => ({
      ...e,
      totalDebit: Number(e.totalDebit),
      totalCredit: Number(e.totalCredit),
      createdAt: e.createdAt.toISOString(),
    })));
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { date, description, reference, lines } = req.body;
    const totalDebit = lines.reduce((s: number, l: any) => s + Number(l.debit), 0);
    const totalCredit = lines.reduce((s: number, l: any) => s + Number(l.credit), 0);
    if (Math.abs(totalDebit - totalCredit) > 0.001) {
      res.status(400).json({ error: "Total debits must equal total credits" });
      return;
    }

    const journalNumber = await getNextJournalNumber();
    const [entry] = await db.insert(journalEntriesTable).values({
      journalNumber,
      date,
      description,
      reference: reference || null,
      totalDebit: totalDebit.toString(),
      totalCredit: totalCredit.toString(),
    }).returning();

    for (const line of lines) {
      const [jl] = await db.insert(journalLinesTable).values({
        journalEntryId: entry.id,
        accountId: line.accountId,
        debit: Number(line.debit).toString(),
        credit: Number(line.credit).toString(),
      }).returning();

      const account = await db.select({ name: accountsTable.name }).from(accountsTable).where(eq(accountsTable.id, line.accountId)).limit(1);
      await db.insert(ledgerTransactionsTable).values({
        journalEntryId: entry.id,
        journalLineId: jl.id,
        accountId: line.accountId,
        date,
        reference: reference || journalNumber,
        description,
        debit: Number(line.debit).toString(),
        credit: Number(line.credit).toString(),
      });
    }

    res.status(201).json({ ...entry, totalDebit: Number(entry.totalDebit), totalCredit: Number(entry.totalCredit), createdAt: entry.createdAt.toISOString() });
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [entry] = await db.select().from(journalEntriesTable).where(eq(journalEntriesTable.id, id));
    if (!entry) { res.status(404).json({ error: "Not found" }); return; }

    const rawLines = await db
      .select({
        id: journalLinesTable.id,
        accountId: journalLinesTable.accountId,
        accountName: accountsTable.name,
        debit: journalLinesTable.debit,
        credit: journalLinesTable.credit,
      })
      .from(journalLinesTable)
      .leftJoin(accountsTable, eq(journalLinesTable.accountId, accountsTable.id))
      .where(eq(journalLinesTable.journalEntryId, id));

    res.json({
      ...entry,
      totalDebit: Number(entry.totalDebit),
      totalCredit: Number(entry.totalCredit),
      createdAt: entry.createdAt.toISOString(),
      lines: rawLines.map(l => ({
        id: l.id,
        accountId: l.accountId,
        accountName: l.accountName ?? "Unknown",
        debit: Number(l.debit),
        credit: Number(l.credit),
      })),
    });
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/:id/reverse", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [original] = await db.select().from(journalEntriesTable).where(eq(journalEntriesTable.id, id));
    if (!original) { res.status(404).json({ error: "Not found" }); return; }

    const origLines = await db.select().from(journalLinesTable).where(eq(journalLinesTable.journalEntryId, id));
    const journalNumber = await getNextJournalNumber();
    const today = new Date().toISOString().split("T")[0];

    const [reversal] = await db.insert(journalEntriesTable).values({
      journalNumber,
      date: today,
      description: `Reversal of ${original.journalNumber}`,
      reference: original.reference,
      totalDebit: original.totalDebit,
      totalCredit: original.totalCredit,
      reversalOfId: original.id,
    }).returning();

    for (const line of origLines) {
      const [jl] = await db.insert(journalLinesTable).values({
        journalEntryId: reversal.id,
        accountId: line.accountId,
        debit: line.credit,  // swap
        credit: line.debit,
      }).returning();

      await db.insert(ledgerTransactionsTable).values({
        journalEntryId: reversal.id,
        journalLineId: jl.id,
        accountId: line.accountId,
        date: today,
        reference: journalNumber,
        description: `Reversal of ${original.journalNumber}`,
        debit: line.credit,
        credit: line.debit,
      });
    }

    await db.update(journalEntriesTable).set({ isReversed: true }).where(eq(journalEntriesTable.id, id));

    res.status(201).json({ ...reversal, totalDebit: Number(reversal.totalDebit), totalCredit: Number(reversal.totalCredit), createdAt: reversal.createdAt.toISOString() });
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
