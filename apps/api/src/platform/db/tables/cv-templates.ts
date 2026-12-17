import { ENTITY_VERSION_INITIAL, type TCvTemplateKey } from "@app/schemas";
import {
	boolean,
	index,
	integer,
	pgTable,
	text,
	timestamp,
	uuid,
} from "drizzle-orm/pg-core";

export const cvTemplates = pgTable(
	"cv_templates",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		key: text("key").$type<TCvTemplateKey>().notNull().unique(),
		name: text("name").notNull(),
		description: text("description").notNull().default(""),
		thumbnailFilePath: text("thumbnail_file_path"),
		isActive: boolean("is_active").notNull().default(true),
		isDefault: boolean("is_default").notNull().default(false),
		version: integer("version").notNull().default(ENTITY_VERSION_INITIAL),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		index("cv_templates_is_active_created_at_idx").on(
			table.isActive,
			table.createdAt,
		),
	],
);
