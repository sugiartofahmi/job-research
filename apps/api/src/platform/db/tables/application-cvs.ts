import {
	APPLICATION_CV_STATUS,
	ENTITY_VERSION_INITIAL,
	type TApplicationCvStatus,
	type TCvContent,
} from "@app/schemas";
import {
	index,
	integer,
	jsonb,
	pgTable,
	text,
	timestamp,
	uuid,
} from "drizzle-orm/pg-core";
import { applications } from "./applications.ts";
import { user } from "./auth.ts";
import { cvTemplates } from "./cv-templates.ts";

export const applicationCvs = pgTable(
	"application_cvs",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		applicationId: uuid("application_id")
			.notNull()
			.unique()
			.references(() => applications.id, { onDelete: "cascade" }),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		templateId: uuid("template_id")
			.notNull()
			.references(() => cvTemplates.id, { onDelete: "restrict" }),
		content: jsonb("content").$type<TCvContent>().notNull(),
		texFilePath: text("tex_file_path"),
		pdfFilePath: text("pdf_file_path"),
		status: text("status")
			.$type<TApplicationCvStatus>()
			.notNull()
			.default(APPLICATION_CV_STATUS.PENDING),
		errorMessage: text("error_message"),
		version: integer("version").notNull().default(ENTITY_VERSION_INITIAL),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		index("application_cvs_user_id_status_idx").on(table.userId, table.status),
	],
);
