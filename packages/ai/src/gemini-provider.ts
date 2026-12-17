import { z } from "zod";
import {
	AI_ERROR_CODE,
	AI_PROVIDER_TYPE,
	CONTENT_TYPE_HEADER,
	DEFAULT_AI_TEMPERATURE,
	DEFAULT_AI_TIMEOUT_MS,
	FENCE_GENERIC_PREFIX,
	FENCE_JSON_PREFIX,
	GEMINI_API_KEY_HEADER,
	GEMINI_DEFAULT_BASE_URL,
	GEMINI_DEFAULT_MODEL,
	HTTP_METHOD_POST,
	HTTP_STATUS_RATE_LIMIT,
	MIME_TYPE,
	ROLE_USER,
} from "./constants.ts";
import { AiError } from "./errors.ts";
import type {
	TAiGenerateStructuredInput,
	TAiGenerateStructuredResult,
	TAiProvider,
	TAiUsage,
} from "./types.ts";

export type TGeminiProviderConfig = {
	apiKey: string;
	model?: string;
	baseUrl?: string;
	timeoutMs?: number;
	fetchFn?: typeof fetch;
};

type TGeminiPartPayload =
	| { text: string }
	| { inline_data: { mime_type: string; data: string } };

type TGeminiApiResponse = {
	candidates?: Array<{
		content?: {
			parts?: Array<{ text?: string }>;
		};
	}>;
	usageMetadata?: {
		promptTokenCount?: number;
		candidatesTokenCount?: number;
		totalTokenCount?: number;
	};
};

const stripMarkdownFences = (rawText: string): string => {
	const trimmed = rawText.trim();
	const hasJsonFence = trimmed.startsWith(FENCE_JSON_PREFIX);
	if (hasJsonFence) {
		const withoutStart = trimmed.slice(FENCE_JSON_PREFIX.length);
		const hasClosing = withoutStart.endsWith(FENCE_GENERIC_PREFIX);
		const inner = hasClosing
			? withoutStart.slice(0, -FENCE_GENERIC_PREFIX.length)
			: withoutStart;
		return inner.trim();
	}

	const hasGenericFence = trimmed.startsWith(FENCE_GENERIC_PREFIX);
	if (hasGenericFence) {
		const withoutStart = trimmed.slice(FENCE_GENERIC_PREFIX.length);
		const hasClosing = withoutStart.endsWith(FENCE_GENERIC_PREFIX);
		const inner = hasClosing
			? withoutStart.slice(0, -FENCE_GENERIC_PREFIX.length)
			: withoutStart;
		return inner.trim();
	}

	return trimmed;
};

const extractResponseText = (payload: TGeminiApiResponse): string | null => {
	const firstCandidate = payload.candidates?.[0];
	const parts = firstCandidate?.content?.parts;
	const hasParts = Array.isArray(parts) && parts.length > 0;
	if (!hasParts) {
		return null;
	}

	const textParts: string[] = [];
	for (const part of parts) {
		const partText = part.text ?? "";
		const hasPartText = partText.length > 0;
		if (hasPartText) {
			textParts.push(partText);
		}
	}

	const joined = textParts.join("\n").trim();
	const isEmpty = joined.length === 0;
	return isEmpty ? null : joined;
};

const extractUsage = (payload: TGeminiApiResponse): TAiUsage => {
	const metadata = payload.usageMetadata;
	return {
		promptTokens: metadata?.promptTokenCount ?? 0,
		outputTokens: metadata?.candidatesTokenCount ?? 0,
		totalTokens: metadata?.totalTokenCount ?? 0,
	};
};

const isTimeoutError = (error: unknown): boolean => {
	const isErrorInstance = error instanceof Error;
	if (!isErrorInstance) {
		return false;
	}

	const isAbortName = error.name === "AbortError";
	const isTimeoutName = error.name === "TimeoutError";
	return isAbortName || isTimeoutName;
};

export const createGeminiProvider = (
	config: TGeminiProviderConfig,
): TAiProvider => {
	const trimmedApiKey = config.apiKey.trim();
	const isMissingKey = trimmedApiKey.length === 0;
	if (isMissingKey) {
		throw new AiError(
			AI_ERROR_CODE.MISSING_API_KEY,
			"Gemini API key is required and cannot be empty",
		);
	}

	const model = (config.model ?? GEMINI_DEFAULT_MODEL).trim();
	const baseUrl = (config.baseUrl ?? GEMINI_DEFAULT_BASE_URL).replace(
		/\/+$/,
		"",
	);
	const timeoutMs = config.timeoutMs ?? DEFAULT_AI_TIMEOUT_MS;
	const fetchImplementation = config.fetchFn ?? fetch;
	const endpoint = `${baseUrl}/models/${model}:generateContent`;

	const generateStructured = async <TSchema extends z.ZodType>(
		input: TAiGenerateStructuredInput<TSchema>,
	): Promise<TAiGenerateStructuredResult<z.infer<TSchema>>> => {
		const documentPart: TGeminiPartPayload | null = input.document
			? {
					inline_data: {
						mime_type: input.document.mimeType,
						data: input.document.data.toString("base64"),
					},
				}
			: null;
		const parts: TGeminiPartPayload[] = documentPart
			? [{ text: input.userPrompt }, documentPart]
			: [{ text: input.userPrompt }];

		const requestBody = {
			system_instruction: {
				parts: [{ text: input.systemPrompt }],
			},
			contents: [
				{
					role: ROLE_USER,
					parts,
				},
			],
			generationConfig: {
				responseMimeType: MIME_TYPE.JSON,
				responseJsonSchema: z.toJSONSchema(input.schema),
				temperature: input.temperature ?? DEFAULT_AI_TEMPERATURE,
			},
		};

		const serializedBody = JSON.stringify(requestBody);
		const timeoutSignal = AbortSignal.timeout(timeoutMs);

		let response: Response;
		try {
			response = await fetchImplementation(endpoint, {
				method: HTTP_METHOD_POST,
				headers: {
					[CONTENT_TYPE_HEADER]: MIME_TYPE.JSON,
					[GEMINI_API_KEY_HEADER]: trimmedApiKey,
				},
				body: serializedBody,
				signal: timeoutSignal,
			});
		} catch (error) {
			const isTimedOut = isTimeoutError(error);
			if (isTimedOut) {
				throw new AiError(
					AI_ERROR_CODE.TIMEOUT,
					`Gemini request timed out after ${timeoutMs}ms`,
				);
			}

			const errorMessage =
				error instanceof Error ? error.message : "Network request failed";
			throw new AiError(
				AI_ERROR_CODE.REQUEST_FAILED,
				`Gemini request failed: ${errorMessage}`,
			);
		}

		const isOkResponse = response.ok;
		if (!isOkResponse) {
			const errorText = await response.text().catch(() => "");
			const isRateLimited = response.status === HTTP_STATUS_RATE_LIMIT;
			if (isRateLimited) {
				throw new AiError(
					AI_ERROR_CODE.RATE_LIMITED,
					"Gemini API rate limit exceeded",
					response.status,
					errorText,
				);
			}

			throw new AiError(
				AI_ERROR_CODE.REQUEST_FAILED,
				`Gemini API returned HTTP ${response.status}`,
				response.status,
				errorText,
			);
		}

		let rawPayload: TGeminiApiResponse;
		try {
			rawPayload = (await response.json()) as TGeminiApiResponse;
		} catch {
			throw new AiError(
				AI_ERROR_CODE.INVALID_RESPONSE,
				"Gemini response body is not valid JSON",
			);
		}

		const rawText = extractResponseText(rawPayload);
		const isMissingText = !rawText;
		if (isMissingText) {
			throw new AiError(
				AI_ERROR_CODE.INVALID_RESPONSE,
				"Gemini returned no text candidates",
			);
		}

		const cleanedJsonText = stripMarkdownFences(rawText);
		let parsedJson: unknown;
		try {
			parsedJson = JSON.parse(cleanedJsonText);
		} catch {
			throw new AiError(
				AI_ERROR_CODE.INVALID_RESPONSE,
				"Gemini candidate output is not valid JSON",
				undefined,
				cleanedJsonText,
			);
		}

		const validation = input.schema.safeParse(parsedJson);
		const isValidSchema = validation.success;
		if (!isValidSchema) {
			const formattedIssues = validation.error.issues
				.map((issue) => `${issue.path.join(".")}: ${issue.message}`)
				.join("; ");
			throw new AiError(
				AI_ERROR_CODE.SCHEMA_VALIDATION_FAILED,
				`Gemini output failed schema validation: ${formattedIssues}`,
				undefined,
				cleanedJsonText,
			);
		}

		const usage = extractUsage(rawPayload);
		return {
			data: validation.data,
			usage,
		};
	};

	return {
		providerType: AI_PROVIDER_TYPE.GEMINI,
		generateStructured,
	};
};
