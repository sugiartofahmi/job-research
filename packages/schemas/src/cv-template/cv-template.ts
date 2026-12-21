import { z } from "zod";

export const CV_TEMPLATE_KEY = {
	GENERAL_ATS: "general-ats",
} as const;

export type TCvTemplateKey =
	(typeof CV_TEMPLATE_KEY)[keyof typeof CV_TEMPLATE_KEY];

export const cvTemplateIdInputSchema = z.object({
	id: z.uuid(),
});
export type TCvTemplateIdInput = z.infer<typeof cvTemplateIdInputSchema>;

export const cvTemplateSchema = z.object({
	id: z.uuid(),
	key: z.string().min(1),
	name: z.string().min(1),
	description: z.string().nullable(),
	isActive: z.boolean(),
	createdAt: z.iso.datetime(),
	updatedAt: z.iso.datetime(),
});
export type TCvTemplate = z.infer<typeof cvTemplateSchema>;

export const cvTemplateListSchema = z.array(cvTemplateSchema);
export type TCvTemplateList = z.infer<typeof cvTemplateListSchema>;

export const cvTemplateCreateInputSchema = z.object({
	key: z.string().trim().min(1).max(100),
	name: z.string().trim().min(1).max(150),
	description: z.string().trim().max(500).nullable().optional(),
	htmlContent: z.string().min(1),
	isActive: z.boolean().default(true),
});
export type TCvTemplateCreateInput = z.infer<
	typeof cvTemplateCreateInputSchema
>;

export const cvTemplateUpdateInputSchema = z.object({
	id: z.uuid(),
	name: z.string().trim().min(1).max(150).optional(),
	description: z.string().trim().max(500).nullable().optional(),
	htmlContent: z.string().min(1).optional(),
	isActive: z.boolean().optional(),
});
export type TCvTemplateUpdateInput = z.infer<
	typeof cvTemplateUpdateInputSchema
>;
