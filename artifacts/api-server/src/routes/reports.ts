import { Router } from "express";
import { db } from "@workspace/db";
import { accountsTable, ledgerTransactionsTable } from "@workspace/db";
import { eq, and, lte, gte, sql } from "drizzle-orm";
import { logger } from "../lib/logger";

const router = Router();

async function getAccountBalance(accountId: number, asOfDate?: string): Promise<number> {
  let query = db
    .select({ balance: sql<number>`coalesce(sum(debit::numeric - credit::numeric), 0)` })
    .from(ledgerTransactionsTable)
    .where(eq(ledgerTransactionsTable.accountId, accountId))
    .$dynamic();
  if (asOfDate) query = query.where(and(eq(ledgerTransactionsTable.accountId, accountId), lte(ledgerTransactionsTable.date, asOfDate)));
  const [row] = await query;
  return Number(row?.balance ?? 0);
}

router.get("/trial-balance", async (req, res) => {
  try {
    const { asOfDate } = req.query as { asOfDate?: string };
    const accounts = await db.select().from(accountsTable).where(eq(accountsTable.isActive, true)).orderBy(accountsTable.code);

    const rows = [];
    let totalDebit = 0;
    let totalCredit = 0;

    for (const account of accounts) {
      const balance = await getAccountBalance(account.id, asOfDate);
      const debit = balance > 0 ? balance : 0;
      const credit = balance < 0 ? Math.abs(balance) : 0;
      totalDebit += debit;
      totalCredit += credit;
      rows.push({
        accountId: account.id,
        accountCode: account.code,
        accountName: account.name,
        accountType: account.type,
        debit,
        credit,
      });
    }

    res.json({
      asOfDate: asOfDate ?? new Date().toISOString().split("T")[0],
      rows,
      totalDebit,
      totalCredit,
      isBalanced: Math.abs(totalDebit - totalCredit) < 0.01,
    });
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/profit-loss", async (req, res) => {
  try {
    const { startDate, endDate } = req.query as { startDate?: string; endDate?: string };
    const sd = startDate ?? new Date(new Date().getFullYear(), 0, 1).toISOString().split("T")[0];
    const ed = endDate ?? new Date().toISOString().split("T")[0];

    const accounts = await db.select().from(accountsTable).where(eq(accountsTable.isActive, true));

    const revenueItems = [];
    const expenseItems = [];
    let revenue = 0;
    let expenses = 0;

    for (const account of accounts.filter(a => a.type === "income" || a.type === "expense")) {
      const [row] = await db
        .select({ balance: sql<number>`coalesce(sum(debit::numeric - credit::numeric), 0)` })
        .from(ledgerTransactionsTable)
        .where(and(
          eq(ledgerTransactionsTable.accountId, account.id),
          gte(ledgerTransactionsTable.date, sd),
          lte(ledgerTransactionsTable.date, ed)
        ));

      const balance = Number(row?.balance ?? 0);
      if (account.type === "income") {
        const amount = Math.abs(balance);
        revenue += amount;
        revenueItems.push({ accountName: account.name, amount });
      } else {
        const amount = Math.abs(balance);
        expenses += amount;
        expenseItems.push({ accountName: account.name, amount });
      }
    }

    res.json({ startDate: sd, endDate: ed, revenue, expenses, netProfit: revenue - expenses, revenueItems, expenseItems });
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/balance-sheet", async (req, res) => {
  try {
    const { asOfDate } = req.query as { asOfDate?: string };
    const ad = asOfDate ?? new Date().toISOString().split("T")[0];
    const accounts = await db.select().from(accountsTable).where(eq(accountsTable.isActive, true));

    const assets = [], liabilities = [], equity = [];
    let totalAssets = 0, totalLiabilities = 0, totalEquity = 0;

    for (const account of accounts) {
      const [row] = await db
        .select({ balance: sql<number>`coalesce(sum(debit::numeric - credit::numeric), 0)` })
        .from(ledgerTransactionsTable)
        .where(and(eq(ledgerTransactionsTable.accountId, account.id), lte(ledgerTransactionsTable.date, ad)));

      const balance = Number(row?.balance ?? 0);
      if (account.type === "asset") {
        totalAssets += balance;
        assets.push({ accountName: account.name, amount: balance });
      } else if (account.type === "liability") {
        totalLiabilities += Math.abs(balance);
        liabilities.push({ accountName: account.name, amount: Math.abs(balance) });
      } else if (account.type === "equity") {
        totalEquity += Math.abs(balance);
        equity.push({ accountName: account.name, amount: Math.abs(balance) });
      }
    }

    res.json({ asOfDate: ad, totalAssets, totalLiabilities, totalEquity, assets, liabilities, equity });
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/cash-flow", async (req, res) => {
  try {
    const { startDate, endDate } = req.query as { startDate?: string; endDate?: string };
    const sd = startDate ?? new Date(new Date().getFullYear(), 0, 1).toISOString().split("T")[0];
    const ed = endDate ?? new Date().toISOString().split("T")[0];

    // Simplified cash flow: operating from income/expense accounts
    const accounts = await db.select().from(accountsTable).where(eq(accountsTable.isActive, true));

    let operating = 0, investing = 0, financing = 0;
    const operatingItems = [], investingItems = [], financingItems = [];

    for (const account of accounts.filter(a => a.type === "income" || a.type === "expense")) {
      const [row] = await db
        .select({ balance: sql<number>`coalesce(sum(debit::numeric - credit::numeric), 0)` })
        .from(ledgerTransactionsTable)
        .where(and(eq(ledgerTransactionsTable.accountId, account.id), gte(ledgerTransactionsTable.date, sd), lte(ledgerTransactionsTable.date, ed)));
      const bal = Number(row?.balance ?? 0);
      const amount = account.type === "income" ? Math.abs(bal) : -Math.abs(bal);
      operating += amount;
      operatingItems.push({ accountName: account.name, amount });
    }

    res.json({ startDate: sd, endDate: ed, operating, investing, financing, netChange: operating + investing + financing, operatingItems, investingItems, financingItems });
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
