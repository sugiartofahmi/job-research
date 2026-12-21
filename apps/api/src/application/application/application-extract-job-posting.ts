import type { TAiProvider, TAiUsage } from "@app/ai";
import { APPLICATION_APPLY_TYPE } from "@app/schemas";
import { z } from "zod";

export const extractedJobSchema = z.object({
	jobTitle: z.string().trim(),
	companyName: z.string().trim(),
	location: z.string().trim(),
	salaryMin: z.number().int().nonnegative().nullable(),
	salaryMax: z.number().int().nonnegative().nullable(),
	salaryCurrency: z.string().trim().nullable(),
	jobSummary: z.string().trim(),
	applyType: z.enum([
		APPLICATION_APPLY_TYPE.EMAIL,
		APPLICATION_APPLY_TYPE.FORM,
	]),
	applyUrl: z.string().trim().nullable(),
	emailTo: z.string().trim(),
});

export type TExtractedJob = z.infer<typeof extractedJobSchema>;

export type TExtractJobInput = {
	readonly jobUrl: string;
	readonly pageTitle: string;
	readonly markdown: string;
	readonly mailtoLinks: readonly string[];
	readonly jobPostingJsonLd?: unknown;
};

export type TExtractJobResult = {
	readonly job: TExtractedJob;
	readonly usage: TAiUsage;
};

export type TExtractJobPostingFn = (
	input: TExtractJobInput,
) => Promise<TExtractJobResult>;

const EXTRACT_JOB_SYSTEM_PROMPT = [
	"You extract structured job posting information from cleaned job page Markdown and optional JSON-LD metadata.",
	"Never invent salary figures or email addresses that are not present in the source.",
	"If salary is not explicitly stated, set salaryMin, salaryMax, and salaryCurrency to null.",
	"Set applyType to 'email' only if an explicit application email address is provided; otherwise set applyType to 'form' and set emailTo to ''.",
	"Format jobSummary as concise Markdown covering role overview, key requirements, and tech stack.",
].join("\n");

export const makeExtractJobPosting =
	(provider: TAiProvider): TExtractJobPostingFn =>
	async (input: TExtractJobInput): Promise<TExtractJobResult> => {
		const hasMailtoLinks = input.mailtoLinks.length > 0;
		const mailtoList = hasMailtoLinks ? input.mailtoLinks.join(", ") : "none";
		const hasJsonLd = !!input.jobPostingJsonLd;
		const jsonLdBlock = hasJsonLd
			? JSON.stringify(input.jobPostingJsonLd)
			: "none";

		const promptLines = [
			`Job URL: ${input.jobUrl}`,
			`Page Title: ${input.pageTitle}`,
			`Detected mailto links: ${mailtoList}`,
			`Detected JobPosting JSON-LD: ${jsonLdBlock}`,
			"",
			"Page Markdown:",
			input.markdown,
		];
		const userPrompt = promptLines.join("\n");

		const result = await provider.generateStructured({
			schema: extractedJobSchema,
			systemPrompt: EXTRACT_JOB_SYSTEM_PROMPT,
			userPrompt,
		});

		return {
			job: result.data,
			usage: result.usage,
		};
	};
