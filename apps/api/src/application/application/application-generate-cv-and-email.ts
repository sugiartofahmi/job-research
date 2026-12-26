import { buildAiProvider, type TAiProvider, type TAiUsage } from "@app/ai";
import { cvContentSchema, type TCvContent } from "@app/schemas";
import { z } from "zod";
import type { TExtractedJob } from "#/application/application/application-extract-job-posting.ts";
import { env } from "#/platform/config/env.ts";
import { geminiApiKeysResolve } from "#/platform/config/env-parsers.ts";

export const generatedCvAndEmailSchema = z.object({
	cvContent: cvContentSchema,
	emailSubject: z.string().trim(),
	emailBody: z.string().trim(),
});

export type TGeneratedCvAndEmail = z.infer<typeof generatedCvAndEmailSchema>;

export type TGenerateCvAndEmailInput = {
	readonly profile: TCvContent;
	readonly job: TExtractedJob;
};

export type TGenerateCvAndEmailResult = {
	readonly generated: TGeneratedCvAndEmail;
	readonly usage: TAiUsage;
};

export type TGenerateCvAndEmailFn = (
	input: TGenerateCvAndEmailInput,
) => Promise<TGenerateCvAndEmailResult>;

const GENERATE_CV_AND_EMAIL_SYSTEM_PROMPT = [
	"You tailor a candidate's CV and write a concise application email for a specific job posting.",
	"CRITICAL: Never fabricate companies, job titles, dates, degrees, awards, or technologies that are not in the candidate's master profile.",
	"You may reword the summary, adjust the headline to align with the target role, reorder skill groups/items by relevance, and emphasize relevant bullet points from existing experiences.",
	"Write a clear, natural, professional emailSubject and emailBody tailored to the company and role.",
].join("\n");

export const createApplicationAiProvider = (): TAiProvider => {
	const apiKeys = geminiApiKeysResolve(env.GEMINI_API_KEY, env.GEMINI_API_KEYS);
	const primaryApiKey = apiKeys[0];
	const hasApiKey = !!primaryApiKey;
	if (hasApiKey) {
		return buildAiProvider({
			gemini: { apiKey: primaryApiKey, apiKeys },
		});
	}
	return buildAiProvider();
};

export const makeGenerateCvAndEmail =
	(provider: TAiProvider): TGenerateCvAndEmailFn =>
	async (
		input: TGenerateCvAndEmailInput,
	): Promise<TGenerateCvAndEmailResult> => {
		const serializedProfile = JSON.stringify(input.profile);
		const serializedJob = JSON.stringify(input.job);

		const promptLines = [
			"Target Job:",
			serializedJob,
			"",
			"Candidate Master Profile:",
			serializedProfile,
		];
		const userPrompt = promptLines.join("\n");

		const result = await provider.generateStructured({
			schema: generatedCvAndEmailSchema,
			systemPrompt: GENERATE_CV_AND_EMAIL_SYSTEM_PROMPT,
			userPrompt,
		});

		return {
			generated: result.data,
			usage: result.usage,
		};
	};
