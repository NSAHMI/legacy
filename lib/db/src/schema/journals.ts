import { pgTable, serial, text, timestamp, numeric, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { accountsTable } from "./accounts";
import { usersTable } from "./users";

export const journalEntriesTable = pgTable("journal_entries", {
  id: serial("id").primaryKey(),
  journalNumber: text("journal_number").notNull().unique(),
  date: text("date").notNull(),
  description: text("description").notNull(),
  reference: text("reference"),
  totalDebit: numeric("total_debit", { precision: 15, scale: 2 }).notNull().default("0"),
  totalCredit: numeric("total_credit", { precision: 15, scale: 2 }).notNull().default("0"),
  isReversed: boolean("is_reversed").notNull().default(false),
  reversalOfId: integer("reversal_of_id"),
  postedById: integer("posted_by_id").references(() => usersTable.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const journalLinesTable = pgTable("journal_lines", {
  id: serial("id").primaryKey(),
  journalEntryId: integer("journal_entry_id").notNull().references(() => journalEntriesTable.id, { onDelete: "cascade" }),
  accountId: integer("account_id").notNull().references(() => accountsTable.id),
  debit: numeric("debit", { precision: 15, scale: 2 }).notNull().default("0"),
  credit: numeric("credit", { precision: 15, scale: 2 }).notNull().default("0"),
});

export const ledgerTransactionsTable = pgTable("ledger_transactions", {
  id: serial("id").primaryKey(),
  journalEntryId: integer("journal_entry_id").notNull().references(() => journalEntriesTable.id),
  journalLineId: integer("journal_line_id").notNull().references(() => journalLinesTable.id),
  accountId: integer("account_id").notNull().references(() => accountsTable.id),
  date: text("date").notNull(),
  reference: text("reference").notNull().default(""),
  description: text("description").notNull(),
  debit: numeric("debit", { precision: 15, scale: 2 }).notNull().default("0"),
  credit: numeric("credit", { precision: 15, scale: 2 }).notNull().default("0"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertJournalEntrySchema = createInsertSchema(journalEntriesTable).omit({ id: true, createdAt: true });
export type InsertJournalEntry = z.infer<typeof insertJournalEntrySchema>;
export type JournalEntry = typeof journalEntriesTable.$inferSelect;
