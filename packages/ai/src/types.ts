import type { z } from "zod";
import type { TAiProviderType } from "./constants.ts";

export type TAiDocumentInput = {
	data: Buffer;
	mimeType: string;
};

export type TAiUsage = {
	promptTokens: number;
	outputTokens: number;
	totalTokens: number;
};

export type TAiGenerateStructuredInput<TSchema extends z.ZodType> = {
	schema: TSchema;
	systemPrompt: string;
	userPrompt: string;
	document?: TAiDocumentInput;
	temperature?: number;
};

export type TAiGenerateStructuredResult<TData> = {
	data: TData;
	usage: TAiUsage;
};

export type TAiGenerateStructuredFn = <TSchema extends z.ZodType>(
	input: TAiGenerateStructuredInput<TSchema>,
) => Promise<TAiGenerateStructuredResult<z.infer<TSchema>>>;

export type TAiProvider = {
	readonly providerType: TAiProviderType;
	generateStructured: TAiGenerateStructuredFn;
};
