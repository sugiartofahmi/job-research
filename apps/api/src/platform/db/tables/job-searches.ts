import {
	JOB_SEARCH_STATUS,
	type TJobSearchFilters,
	type TJobSearchResultItem,
	type TJobSearchStatus,
} from "@app/schemas";
import { sql } from "drizzle-orm";
import {
	index,
	integer,
	jsonb,
	pgTable,
	text,
	timestamp,
	uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth.ts";

export const jobSearches = pgTable(
	"job_searches",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		query: text("query").notNull(),
		location: text("location"),
		filters: jsonb("filters")
			.$type<TJobSearchFilters>()
			.notNull()
			.default(sql`'{}'::jsonb`),
		results: jsonb("results")
			.$type<readonly TJobSearchResultItem[]>()
			.notNull()
			.default(sql`'[]'::jsonb`),
		resultCount: integer("result_count").notNull().default(0),
		status: text("status")
			.$type<TJobSearchStatus>()
			.notNull()
			.default(JOB_SEARCH_STATUS.COMPLETED),
		errorMessage: text("error_message"),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		index("job_searches_user_id_created_at_idx").on(
			table.userId,
			table.createdAt,
		),
		index("job_searches_status_updated_at_idx").on(
			table.status,
			table.updatedAt,
		),
	],
);
