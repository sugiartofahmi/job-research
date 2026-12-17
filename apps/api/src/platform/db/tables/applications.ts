import {
	APPLICATION_APPLY_TYPE,
	APPLICATION_STATUS,
	ENTITY_VERSION_INITIAL,
	type TApplicationApplyType,
	type TApplicationSource,
	type TApplicationStatus,
} from "@app/schemas";
import {
	index,
	integer,
	pgTable,
	text,
	timestamp,
	uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth.ts";
import { jobSearches } from "./job-searches.ts";

export const applications = pgTable(
	"applications",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		jobSearchId: uuid("job_search_id").references(() => jobSearches.id, {
			onDelete: "set null",
		}),
		source: text("source").$type<TApplicationSource>().notNull(),
		jobUrl: text("job_url").notNull(),
		jobTitle: text("job_title").notNull().default(""),
		companyName: text("company_name").notNull().default(""),
		location: text("location").notNull().default(""),
		salaryMin: integer("salary_min"),
		salaryMax: integer("salary_max"),
		salaryCurrency: text("salary_currency"),
		jobSummary: text("job_summary").notNull().default(""),
		applyType: text("apply_type")
			.$type<TApplicationApplyType>()
			.notNull()
			.default(APPLICATION_APPLY_TYPE.FORM),
		applyUrl: text("apply_url"),
		emailTo: text("email_to").notNull().default(""),
		emailSubject: text("email_subject").notNull().default(""),
		emailBody: text("email_body").notNull().default(""),
		status: text("status")
			.$type<TApplicationStatus>()
			.notNull()
			.default(APPLICATION_STATUS.QUEUED),
		errorMessage: text("error_message"),
		appliedAt: timestamp("applied_at", { withTimezone: true }),
		version: integer("version").notNull().default(ENTITY_VERSION_INITIAL),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		index("applications_user_id_status_created_at_idx").on(
			table.userId,
			table.status,
			table.createdAt,
		),
		index("applications_user_id_job_url_idx").on(table.userId, table.jobUrl),
		index("applications_status_updated_at_idx").on(
			table.status,
			table.updatedAt,
		),
	],
);
