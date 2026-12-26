import { z } from "zod";

export const jobSearchFiltersSchema = z.object({
	sites: z.array(z.string().trim().min(1)).optional(),
	dateRange: z.string().trim().min(1).optional(),
	country: z.string().trim().min(2).max(5).optional(),
	language: z.string().trim().min(2).max(10).optional(),
});

export type TJobSearchFilters = z.infer<typeof jobSearchFiltersSchema>;

export const jobSearchOptionItemSchema = z.object({
	code: z.string().min(1),
	label: z.string().min(1),
});
export type TJobSearchOptionItem = z.infer<typeof jobSearchOptionItemSchema>;

export const jobSearchOptionsSchema = z.object({
	defaultCountry: z.string().min(1),
	defaultLanguage: z.string().min(1),
	countries: z.array(jobSearchOptionItemSchema),
	languages: z.array(jobSearchOptionItemSchema),
});
export type TJobSearchOptions = z.infer<typeof jobSearchOptionsSchema>;

export const jobSearchResultItemSchema = z.object({
	position: z.number().int().positive(),
	title: z.string(),
	url: z.string().url(),
	domain: z.string(),
	snippet: z.string(),
});

export type TJobSearchResultItem = z.infer<typeof jobSearchResultItemSchema>;

import { paginated, paginationSchema } from "../shared/pagination.ts";

export const jobSearchIdInputSchema = z.object({
	id: z.uuid(),
});
export type TJobSearchIdInput = z.infer<typeof jobSearchIdInputSchema>;

export const jobSearchCreateInputSchema = z.object({
	query: z.string().trim().min(1).max(300),
	location: z.string().trim().min(1).max(150).optional(),
	filters: jobSearchFiltersSchema.optional(),
});
export type TJobSearchCreateInput = z.infer<typeof jobSearchCreateInputSchema>;

export const JOB_SEARCH_STATUS = {
	QUEUED: "queued",
	PROCESSING: "processing",
	COMPLETED: "completed",
	FAILED: "failed",
} as const;

export type TJobSearchStatus =
	(typeof JOB_SEARCH_STATUS)[keyof typeof JOB_SEARCH_STATUS];

export const jobSearchStatusSchema = z.enum([
	JOB_SEARCH_STATUS.QUEUED,
	JOB_SEARCH_STATUS.PROCESSING,
	JOB_SEARCH_STATUS.COMPLETED,
	JOB_SEARCH_STATUS.FAILED,
]);

export const jobSearchSchema = z.object({
	id: z.uuid(),
	userId: z.string().min(1),
	query: z.string(),
	location: z.string().nullable(),
	filters: jobSearchFiltersSchema,
	results: z.array(jobSearchResultItemSchema),
	resultCount: z.number().int().min(0),
	status: jobSearchStatusSchema,
	errorMessage: z.string().nullable(),
	createdAt: z.iso.datetime(),
	updatedAt: z.iso.datetime(),
});
export type TJobSearch = z.infer<typeof jobSearchSchema>;

export const jobSearchListInputSchema = paginationSchema;
export type TJobSearchListInput = z.infer<typeof jobSearchListInputSchema>;

export const jobSearchListSchema = paginated(jobSearchSchema);
export type TJobSearchList = z.infer<typeof jobSearchListSchema>;
