import {
	ENTITY_VERSION_INITIAL,
	type TProfileAward,
	type TProfileCertification,
	type TProfileEducation,
	type TProfileExperience,
	type TProfileLink,
	type TProfileProject,
	type TProfileSkillGroup,
} from "@app/schemas";
import { sql } from "drizzle-orm";
import {
	integer,
	jsonb,
	pgTable,
	text,
	timestamp,
	uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth.ts";

export const profiles = pgTable("profiles", {
	id: uuid("id").primaryKey().defaultRandom(),
	userId: text("user_id")
		.notNull()
		.unique()
		.references(() => user.id, { onDelete: "cascade" }),
	fullName: text("full_name").notNull().default(""),
	headline: text("headline").notNull().default(""),
	email: text("email").notNull().default(""),
	phone: text("phone").notNull().default(""),
	location: text("location").notNull().default(""),
	links: jsonb("links")
		.$type<readonly TProfileLink[]>()
		.notNull()
		.default(sql`'[]'::jsonb`),
	summary: text("summary").notNull().default(""),
	skills: jsonb("skills")
		.$type<readonly TProfileSkillGroup[]>()
		.notNull()
		.default(sql`'[]'::jsonb`),
	experiences: jsonb("experiences")
		.$type<readonly TProfileExperience[]>()
		.notNull()
		.default(sql`'[]'::jsonb`),
	projects: jsonb("projects")
		.$type<readonly TProfileProject[]>()
		.notNull()
		.default(sql`'[]'::jsonb`),
	education: jsonb("education")
		.$type<readonly TProfileEducation[]>()
		.notNull()
		.default(sql`'[]'::jsonb`),
	awards: jsonb("awards")
		.$type<readonly TProfileAward[]>()
		.notNull()
		.default(sql`'[]'::jsonb`),
	certifications: jsonb("certifications")
		.$type<readonly TProfileCertification[]>()
		.notNull()
		.default(sql`'[]'::jsonb`),
	sourcePdfFilePath: text("source_pdf_file_path"),
	version: integer("version").notNull().default(ENTITY_VERSION_INITIAL),
	createdAt: timestamp("created_at", { withTimezone: true })
		.notNull()
		.defaultNow(),
	updatedAt: timestamp("updated_at", { withTimezone: true })
		.notNull()
		.defaultNow(),
});
