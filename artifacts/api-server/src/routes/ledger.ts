import { Router } from "express";
import { db } from "@workspace/db";
import { ledgerTransactionsTable, accountsTable } from "@workspace/db";
import { eq, and, gte, lte, ilike, desc } from "drizzle-orm";
import { sql } from "drizzle-orm";
import { logger } from "../lib/logger";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const { accountId, startDate, endDate, search } = req.query as {
      accountId?: string; startDate?: string; endDate?: string; search?: string;
    };

    let query = db
      .select({
        id: ledgerTransactionsTable.id,
        date: ledgerTransactionsTable.date,
        reference: ledgerTransactionsTable.reference,
        description: ledgerTransactionsTable.description,
        accountId: ledgerTransactionsTable.accountId,
        accountName: accountsTable.name,
        debit: ledgerTransactionsTable.debit,
        credit: ledgerTransactionsTable.credit,
      })
      .from(ledgerTransactionsTable)
      .leftJoin(accountsTable, eq(ledgerTransactionsTable.accountId, accountsTable.id))
      .orderBy(desc(ledgerTransactionsTable.date), desc(ledgerTransactionsTable.id))
      .$dynamic();

    const conditions = [];
    if (accountId) conditions.push(eq(ledgerTransactionsTable.accountId, parseInt(accountId, 10)));
    if (startDate) conditions.push(gte(ledgerTransactionsTable.date, startDate));
    if (endDate) conditions.push(lte(ledgerTransactionsTable.date, endDate));
    if (conditions.length > 0) query = query.where(and(...conditions));

    let txns = await query;
    if (search) {
      txns = txns.filter(t => t.description.toLowerCase().includes(search.toLowerCase()) || t.reference.toLowerCase().includes(search.toLowerCase()));
    }

    // Compute running balance
    let runningBalance = 0;
    const result = [...txns].reverse().map(t => {
      runningBalance += Number(t.debit) - Number(t.credit);
      return { ...t, accountName: t.accountName ?? "Unknown", debit: Number(t.debit), credit: Number(t.credit), runningBalance };
    }).reverse();

    res.json(result);
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
