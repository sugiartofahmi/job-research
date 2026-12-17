import {
	ENTITY_VERSION_INITIAL,
	type TApplicationNoteCategory,
} from "@app/schemas";
import {
	index,
	integer,
	pgTable,
	text,
	timestamp,
	uuid,
} from "drizzle-orm/pg-core";
import { applications } from "./applications.ts";
import { user } from "./auth.ts";

export const applicationNotes = pgTable(
	"application_notes",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		applicationId: uuid("application_id")
			.notNull()
			.references(() => applications.id, { onDelete: "cascade" }),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		category: text("category").$type<TApplicationNoteCategory>().notNull(),
		title: text("title").notNull().default(""),
		content: text("content").notNull().default(""),
		version: integer("version").notNull().default(ENTITY_VERSION_INITIAL),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		index("application_notes_application_id_category_created_at_idx").on(
			table.applicationId,
			table.category,
			table.createdAt,
		),
		index("application_notes_application_id_created_at_idx").on(
			table.applicationId,
			table.createdAt,
		),
	],
);
