import type { TCvTemplate } from "@app/schemas";
import type { TCvTemplateRow } from "#/cv-template/domain/cv-template.ts";

export const toCvTemplateDto = (row: TCvTemplateRow): TCvTemplate => ({
	id: row.id,
	key: row.key,
	name: row.name,
	description: row.description,
	isActive: row.isActive,
	createdAt: row.createdAt.toISOString(),
	updatedAt: row.updatedAt.toISOString(),
});
