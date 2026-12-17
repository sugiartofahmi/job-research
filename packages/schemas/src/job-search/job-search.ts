import { z } from "zod";

export const jobSearchFiltersSchema = z.object({
	sites: z.array(z.string().trim().min(1)).optional(),
	dateRange: z.string().trim().min(1).optional(),
});

export type TJobSearchFilters = z.infer<typeof jobSearchFiltersSchema>;

export const jobSearchResultItemSchema = z.object({
	position: z.number().int().positive(),
	title: z.string(),
	url: z.string().url(),
	domain: z.string(),
	snippet: z.string(),
});

export type TJobSearchResultItem = z.infer<typeof jobSearchResultItemSchema>;
