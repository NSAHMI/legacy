import { Router } from "express";
import { db } from "@workspace/db";
import { customersTable, invoicesTable } from "@workspace/db";
import { eq, ilike, sql, desc } from "drizzle-orm";
import { logger } from "../lib/logger";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const { search } = req.query as { search?: string };
    let rows = await db.select().from(customersTable).orderBy(desc(customersTable.createdAt));
    if (search) {
      rows = rows.filter(c =>
        c.businessName.toLowerCase().includes(search.toLowerCase()) ||
        c.contactName.toLowerCase().includes(search.toLowerCase()) ||
        c.email.toLowerCase().includes(search.toLowerCase())
      );
    }

    // Add financial summaries
    const result = await Promise.all(rows.map(async (c) => {
      const [totals] = await db
        .select({
          totalInvoiced: sql<number>`coalesce(sum(grand_total::numeric), 0)`,
          outstanding: sql<number>`coalesce(sum(case when status in ('sent','overdue') then grand_total::numeric else 0 end), 0)`,
        })
        .from(invoicesTable)
        .where(eq(invoicesTable.customerId, c.id));
      return {
        ...c,
        totalInvoiced: Number(totals?.totalInvoiced ?? 0),
        outstandingBalance: Number(totals?.outstanding ?? 0),
        createdAt: c.createdAt.toISOString(),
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
    const { businessName, contactName, email, phone, address, taxNumber } = req.body;
    const [customer] = await db.insert(customersTable).values({
      businessName, contactName, email,
      phone: phone || null,
      address: address || null,
      taxNumber: taxNumber || null,
    }).returning();
    res.status(201).json({
      ...customer,
      totalInvoiced: 0,
      outstandingBalance: 0,
      createdAt: customer.createdAt.toISOString(),
    });
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [customer] = await db.select().from(customersTable).where(eq(customersTable.id, id));
    if (!customer) { res.status(404).json({ error: "Not found" }); return; }

    const [totals] = await db
      .select({
        totalInvoiced: sql<number>`coalesce(sum(grand_total::numeric), 0)`,
        outstanding: sql<number>`coalesce(sum(case when status in ('sent','overdue') then grand_total::numeric else 0 end), 0)`,
      })
      .from(invoicesTable)
      .where(eq(invoicesTable.customerId, id));

    res.json({
      ...customer,
      totalInvoiced: Number(totals?.totalInvoiced ?? 0),
      outstandingBalance: Number(totals?.outstanding ?? 0),
      createdAt: customer.createdAt.toISOString(),
    });
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { businessName, contactName, email, phone, address, taxNumber } = req.body;
    const [customer] = await db
      .update(customersTable)
      .set({ businessName, contactName, email, phone, address, taxNumber })
      .where(eq(customersTable.id, id))
      .returning();
    if (!customer) { res.status(404).json({ error: "Not found" }); return; }
    res.json({ ...customer, totalInvoiced: 0, outstandingBalance: 0, createdAt: customer.createdAt.toISOString() });
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await db.delete(customersTable).where(eq(customersTable.id, id));
    res.status(204).send();
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/:id/invoices", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const invoices = await db.select().from(invoicesTable).where(eq(invoicesTable.customerId, id)).orderBy(desc(invoicesTable.createdAt));
    const customer = await db.select({ name: customersTable.businessName }).from(customersTable).where(eq(customersTable.id, id)).limit(1);
    res.json(invoices.map(i => ({
      ...i,
      customerName: customer[0]?.name ?? "Unknown",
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

export default router;
