import { Router } from "express";
import { db } from "@workspace/db";
import {
  invoicesTable, invoiceItemsTable, customersTable,
  journalEntriesTable, journalLinesTable, ledgerTransactionsTable, accountsTable
} from "@workspace/db";
import { eq, desc, and, sql } from "drizzle-orm";
import { logger } from "../lib/logger";

const router = Router();

async function getNextInvoiceNumber(): Promise<string> {
  const [row] = await db.select({ count: sql<number>`count(*)` }).from(invoicesTable);
  const num = (Number(row?.count ?? 0) + 1).toString().padStart(4, "0");
  return `INV-${num}`;
}

async function getNextJournalNumber(): Promise<string> {
  const [row] = await db.select({ count: sql<number>`count(*)` }).from(journalEntriesTable);
  const num = (Number(row?.count ?? 0) + 1).toString().padStart(4, "0");
  return `JE-${num}`;
}

router.get("/", async (req, res) => {
  try {
    const { status, customerId } = req.query as { status?: string; customerId?: string };
    let query = db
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
      .$dynamic();

    const conditions = [];
    if (status) conditions.push(eq(invoicesTable.status, status as any));
    if (customerId) conditions.push(eq(invoicesTable.customerId, parseInt(customerId, 10)));
    if (conditions.length > 0) query = query.where(and(...conditions));

    const invoices = await query;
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

router.post("/", async (req, res) => {
  try {
    const { customerId, invoiceDate, dueDate, tax, discount, notes, items } = req.body;

    const subtotal = items.reduce((sum: number, item: any) => sum + item.quantity * item.unitPrice, 0);
    const taxAmount = Number(tax ?? 0);
    const discountAmount = Number(discount ?? 0);
    const grandTotal = subtotal + taxAmount - discountAmount;

    const invoiceNumber = await getNextInvoiceNumber();

    const [invoice] = await db.insert(invoicesTable).values({
      invoiceNumber,
      customerId,
      invoiceDate,
      dueDate,
      tax: taxAmount.toString(),
      discount: discountAmount.toString(),
      subtotal: subtotal.toString(),
      grandTotal: grandTotal.toString(),
      notes: notes || null,
    }).returning();

    await db.insert(invoiceItemsTable).values(
      items.map((item: any) => ({
        invoiceId: invoice.id,
        description: item.description,
        quantity: item.quantity.toString(),
        unitPrice: item.unitPrice.toString(),
        amount: (item.quantity * item.unitPrice).toString(),
      }))
    );

    // Create journal entry (Debit: Accounts Receivable, Credit: Sales Revenue)
    const arAccount = await db.select().from(accountsTable).where(eq(accountsTable.code, "1200")).limit(1);
    const salesAccount = await db.select().from(accountsTable).where(eq(accountsTable.code, "4000")).limit(1);

    if (arAccount.length && salesAccount.length) {
      const journalNumber = await getNextJournalNumber();
      const [je] = await db.insert(journalEntriesTable).values({
        journalNumber,
        date: invoiceDate,
        description: `Invoice ${invoiceNumber}`,
        reference: invoiceNumber,
        totalDebit: grandTotal.toString(),
        totalCredit: grandTotal.toString(),
      }).returning();

      const [line1] = await db.insert(journalLinesTable).values({
        journalEntryId: je.id,
        accountId: arAccount[0].id,
        debit: grandTotal.toString(),
        credit: "0",
      }).returning();

      const [line2] = await db.insert(journalLinesTable).values({
        journalEntryId: je.id,
        accountId: salesAccount[0].id,
        debit: "0",
        credit: grandTotal.toString(),
      }).returning();

      await db.insert(ledgerTransactionsTable).values([
        {
          journalEntryId: je.id,
          journalLineId: line1.id,
          accountId: arAccount[0].id,
          date: invoiceDate,
          reference: invoiceNumber,
          description: `Invoice ${invoiceNumber}`,
          debit: grandTotal.toString(),
          credit: "0",
        },
        {
          journalEntryId: je.id,
          journalLineId: line2.id,
          accountId: salesAccount[0].id,
          date: invoiceDate,
          reference: invoiceNumber,
          description: `Invoice ${invoiceNumber}`,
          debit: "0",
          credit: grandTotal.toString(),
        },
      ]);
    }

    const customer = await db.select({ name: customersTable.businessName }).from(customersTable).where(eq(customersTable.id, customerId)).limit(1);
    res.status(201).json({
      ...invoice,
      customerName: customer[0]?.name ?? "Unknown",
      subtotal: Number(invoice.subtotal),
      tax: Number(invoice.tax),
      discount: Number(invoice.discount),
      grandTotal: Number(invoice.grandTotal),
      createdAt: invoice.createdAt.toISOString(),
    });
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [invoice] = await db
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
      .where(eq(invoicesTable.id, id));

    if (!invoice) { res.status(404).json({ error: "Not found" }); return; }

    const items = await db.select().from(invoiceItemsTable).where(eq(invoiceItemsTable.invoiceId, id));

    res.json({
      ...invoice,
      customerName: invoice.customerName ?? "Unknown",
      subtotal: Number(invoice.subtotal),
      tax: Number(invoice.tax),
      discount: Number(invoice.discount),
      grandTotal: Number(invoice.grandTotal),
      createdAt: invoice.createdAt.toISOString(),
      items: items.map(item => ({
        ...item,
        quantity: Number(item.quantity),
        unitPrice: Number(item.unitPrice),
        amount: Number(item.amount),
      })),
    });
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { invoiceDate, dueDate, status, tax, discount, notes } = req.body;
    const update: Record<string, unknown> = {};
    if (invoiceDate) update.invoiceDate = invoiceDate;
    if (dueDate) update.dueDate = dueDate;
    if (status) update.status = status;
    if (tax !== undefined) update.tax = tax.toString();
    if (discount !== undefined) update.discount = discount.toString();
    if (notes !== undefined) update.notes = notes;

    const [invoice] = await db.update(invoicesTable).set(update).where(eq(invoicesTable.id, id)).returning();
    if (!invoice) { res.status(404).json({ error: "Not found" }); return; }
    const customer = await db.select({ name: customersTable.businessName }).from(customersTable).where(eq(customersTable.id, invoice.customerId)).limit(1);
    res.json({
      ...invoice,
      customerName: customer[0]?.name ?? "Unknown",
      subtotal: Number(invoice.subtotal),
      tax: Number(invoice.tax),
      discount: Number(invoice.discount),
      grandTotal: Number(invoice.grandTotal),
      createdAt: invoice.createdAt.toISOString(),
    });
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [invoice] = await db.select().from(invoicesTable).where(eq(invoicesTable.id, id));
    if (!invoice || invoice.status !== "draft") {
      res.status(400).json({ error: "Only draft invoices can be deleted" });
      return;
    }
    await db.delete(invoicesTable).where(eq(invoicesTable.id, id));
    res.status(204).send();
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/:id/send", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [invoice] = await db.update(invoicesTable).set({ status: "sent" }).where(eq(invoicesTable.id, id)).returning();
    if (!invoice) { res.status(404).json({ error: "Not found" }); return; }
    const customer = await db.select({ name: customersTable.businessName }).from(customersTable).where(eq(customersTable.id, invoice.customerId)).limit(1);
    res.json({ ...invoice, customerName: customer[0]?.name ?? "Unknown", subtotal: Number(invoice.subtotal), tax: Number(invoice.tax), discount: Number(invoice.discount), grandTotal: Number(invoice.grandTotal), createdAt: invoice.createdAt.toISOString() });
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/:id/mark-paid", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [invoice] = await db.select().from(invoicesTable).where(eq(invoicesTable.id, id));
    if (!invoice) { res.status(404).json({ error: "Not found" }); return; }

    await db.update(invoicesTable).set({ status: "paid" }).where(eq(invoicesTable.id, id));

    // Journal: Debit Cash, Credit Accounts Receivable
    const cashAccount = await db.select().from(accountsTable).where(eq(accountsTable.code, "1000")).limit(1);
    const arAccount = await db.select().from(accountsTable).where(eq(accountsTable.code, "1200")).limit(1);

    if (cashAccount.length && arAccount.length) {
      const journalNumber = await getNextJournalNumber();
      const amount = Number(invoice.grandTotal);
      const today = new Date().toISOString().split("T")[0];

      const [je] = await db.insert(journalEntriesTable).values({
        journalNumber,
        date: today,
        description: `Payment received for ${invoice.invoiceNumber}`,
        reference: invoice.invoiceNumber,
        totalDebit: amount.toString(),
        totalCredit: amount.toString(),
      }).returning();

      const [line1] = await db.insert(journalLinesTable).values({
        journalEntryId: je.id,
        accountId: cashAccount[0].id,
        debit: amount.toString(),
        credit: "0",
      }).returning();

      const [line2] = await db.insert(journalLinesTable).values({
        journalEntryId: je.id,
        accountId: arAccount[0].id,
        debit: "0",
        credit: amount.toString(),
      }).returning();

      await db.insert(ledgerTransactionsTable).values([
        {
          journalEntryId: je.id,
          journalLineId: line1.id,
          accountId: cashAccount[0].id,
          date: today,
          reference: invoice.invoiceNumber,
          description: `Payment received for ${invoice.invoiceNumber}`,
          debit: amount.toString(),
          credit: "0",
        },
        {
          journalEntryId: je.id,
          journalLineId: line2.id,
          accountId: arAccount[0].id,
          date: today,
          reference: invoice.invoiceNumber,
          description: `Payment received for ${invoice.invoiceNumber}`,
          debit: "0",
          credit: amount.toString(),
        },
      ]);
    }

    const updated = await db.select().from(invoicesTable).where(eq(invoicesTable.id, id)).limit(1);
    const customer = await db.select({ name: customersTable.businessName }).from(customersTable).where(eq(customersTable.id, invoice.customerId)).limit(1);
    res.json({ ...updated[0], customerName: customer[0]?.name ?? "Unknown", subtotal: Number(updated[0].subtotal), tax: Number(updated[0].tax), discount: Number(updated[0].discount), grandTotal: Number(updated[0].grandTotal), createdAt: updated[0].createdAt.toISOString() });
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
