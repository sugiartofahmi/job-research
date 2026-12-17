import type {
	TCreditReferenceType,
	TCreditTransactionCategory,
	TCreditTransactionType,
} from "@app/schemas";
import { sql } from "drizzle-orm";
import {
	check,
	index,
	integer,
	pgTable,
	text,
	timestamp,
	uniqueIndex,
	uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth.ts";
import { credits } from "./credits.ts";

export const creditTransactions = pgTable(
	"credit_transactions",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		creditId: uuid("credit_id")
			.notNull()
			.references(() => credits.id, { onDelete: "cascade" }),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		type: text("type").$type<TCreditTransactionType>().notNull(),
		amount: integer("amount").notNull(),
		balanceAfter: integer("balance_after").notNull(),
		category: text("category").$type<TCreditTransactionCategory>().notNull(),
		referenceType: text("reference_type").$type<TCreditReferenceType>(),
		referenceId: text("reference_id"),
		createdBy: text("created_by").references(() => user.id, {
			onDelete: "set null",
		}),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		check("credit_transactions_amount_positive_chk", sql`${table.amount} > 0`),
		uniqueIndex("credit_transactions_reference_category_uidx")
			.on(table.referenceId, table.referenceType, table.category)
			.where(sql`${table.referenceId} is not null`),
		index("credit_transactions_user_id_created_at_idx").on(
			table.userId,
			table.createdAt,
		),
		index("credit_transactions_user_id_category_created_at_idx").on(
			table.userId,
			table.category,
			table.createdAt,
		),
		index("credit_transactions_credit_id_created_at_idx").on(
			table.creditId,
			table.createdAt,
		),
	],
);
