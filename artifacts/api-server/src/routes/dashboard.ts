import { Router } from "express";
import { db } from "@workspace/db";
import { invoicesTable, customersTable, ledgerTransactionsTable, accountsTable } from "@workspace/db";
import { eq, sql, desc, and, inArray } from "drizzle-orm";
import { logger } from "../lib/logger";

const router = Router();

router.get("/summary", async (_req, res) => {
  try {
    const [customers] = await db.select({ count: sql<number>`count(*)` }).from(customersTable);

    // Revenue from paid invoices
    const [revenueRow] = await db
      .select({ total: sql<number>`coalesce(sum(grand_total::numeric), 0)` })
      .from(invoicesTable)
      .where(eq(invoicesTable.status, "paid"));

    // Outstanding invoices (sent)
    const [outstandingRow] = await db
      .select({ total: sql<number>`coalesce(sum(grand_total::numeric), 0)` })
      .from(invoicesTable)
      .where(eq(invoicesTable.status, "sent"));

    // Overdue
    const today = new Date().toISOString().split("T")[0];
    const [overdueRow] = await db
      .select({
        count: sql<number>`count(*)`,
        amount: sql<number>`coalesce(sum(grand_total::numeric), 0)`
      })
      .from(invoicesTable)
      .where(and(eq(invoicesTable.status, "overdue")));

    // Expenses from ledger (expense accounts)
    const expenseAccounts = await db.select({ id: accountsTable.id }).from(accountsTable).where(eq(accountsTable.type, "expense"));
    const expenseIds = expenseAccounts.map(a => a.id);

    let totalExpenses = 0;
    if (expenseIds.length > 0) {
      const [expRow] = await db
        .select({ total: sql<number>`coalesce(sum(debit::numeric), 0)` })
        .from(ledgerTransactionsTable)
        .where(inArray(ledgerTransactionsTable.accountId, expenseIds));
      totalExpenses = Number(expRow?.total ?? 0);
    }

    // Cash balance (asset accounts debit - credit)
    const [cashRow] = await db
      .select({ balance: sql<number>`coalesce(sum(debit::numeric - credit::numeric), 0)` })
      .from(ledgerTransactionsTable)
      .where(sql`account_id IN (SELECT id FROM accounts WHERE type = 'asset')`);

    const totalRevenue = Number(revenueRow?.total ?? 0);
    const cashBalance = Number(cashRow?.balance ?? 0);

    res.json({
      totalRevenue,
      totalExpenses,
      netProfit: totalRevenue - totalExpenses,
      cashBalance,
      outstandingInvoices: Number(outstandingRow?.total ?? 0),
      totalCustomers: Number(customers?.count ?? 0),
      overdueCount: Number(overdueRow?.count ?? 0),
      overdueAmount: Number(overdueRow?.amount ?? 0),
    });
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/revenue-trend", async (_req, res) => {
  try {
    const months = [];
    const now = new Date();
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const year = d.getFullYear();
      const month = d.getMonth() + 1;
      const monthStr = `${year}-${String(month).padStart(2, "0")}`;

      const [revRow] = await db
        .select({ total: sql<number>`coalesce(sum(grand_total::numeric), 0)` })
        .from(invoicesTable)
        .where(and(eq(invoicesTable.status, "paid"), sql`to_char(created_at, 'YYYY-MM') = ${monthStr}`));

      const [expRow] = await db
        .select({ total: sql<number>`coalesce(sum(debit::numeric), 0)` })
        .from(ledgerTransactionsTable)
        .where(and(
          sql`account_id IN (SELECT id FROM accounts WHERE type = 'expense')`,
          sql`to_char(created_at, 'YYYY-MM') = ${monthStr}`
        ));

      const revenue = Number(revRow?.total ?? 0);
      const expenses = Number(expRow?.total ?? 0);
      months.push({
        month: d.toLocaleString("default", { month: "short", year: "2-digit" }),
        revenue,
        expenses,
        profit: revenue - expenses,
      });
    }
    res.json(months);
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/recent-transactions", async (_req, res) => {
  try {
    const txns = await db
      .select({
        id: ledgerTransactionsTable.id,
        date: ledgerTransactionsTable.date,
        reference: ledgerTransactionsTable.reference,
        description: ledgerTransactionsTable.description,
        accountId: ledgerTransactionsTable.accountId,
        accountName: accountsTable.name,
        debit: ledgerTransactionsTable.debit,
        credit: ledgerTransactionsTable.credit,
        runningBalance: sql<number>`0`,
      })
      .from(ledgerTransactionsTable)
      .leftJoin(accountsTable, eq(ledgerTransactionsTable.accountId, accountsTable.id))
      .orderBy(desc(ledgerTransactionsTable.createdAt))
      .limit(10);

    res.json(txns.map(t => ({
      ...t,
      accountName: t.accountName ?? "Unknown",
      debit: Number(t.debit),
      credit: Number(t.credit),
      runningBalance: Number(t.debit) - Number(t.credit),
    })));
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/recent-invoices", async (_req, res) => {
  try {
    const invoices = await db
      .select({
        id: invoicesTable.id,
        invoiceNumber: invoicesTable.invoiceNumber,
        customerId: invoicesTable.customerId,
        customerName: customersTable.businessName,
        invoiceDate: invoicesTable.invoiceDate,
        dueDate: invoicesTable.dueDate,
        status: invoicesTable.status,
        subtotal: invoicesTable.subtotal,
        tax: invoicesTable.tax,
        discount: invoicesTable.discount,
        grandTotal: invoicesTable.grandTotal,
        notes: invoicesTable.notes,
        createdAt: invoicesTable.createdAt,
      })
      .from(invoicesTable)
      .leftJoin(customersTable, eq(invoicesTable.customerId, customersTable.id))
      .orderBy(desc(invoicesTable.createdAt))
      .limit(5);

    res.json(invoices.map(i => ({
      ...i,
      customerName: i.customerName ?? "Unknown",
      subtotal: Number(i.subtotal),
      tax: Number(i.tax),
      discount: Number(i.discount),
      grandTotal: Number(i.grandTotal),
      createdAt: i.createdAt.toISOString(),
    })));
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/invoice-status-breakdown", async (_req, res) => {
  try {
    const rows = await db
      .select({
        status: invoicesTable.status,
        count: sql<number>`count(*)`,
        total: sql<number>`coalesce(sum(grand_total::numeric), 0)`,
      })
      .from(invoicesTable)
      .groupBy(invoicesTable.status);

    res.json(rows.map(r => ({
      status: r.status,
      count: Number(r.count),
      total: Number(r.total),
    })));
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
