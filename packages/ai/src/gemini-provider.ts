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
	GEMINI_FALLBACK_MODELS,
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
	apiKey?: string;
	apiKeys?: readonly string[];
	model?: string;
	fallbackModels?: readonly string[];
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

type TGeminiRequestParams = {
	readonly model: string;
	readonly apiKey: string;
	readonly serializedBody: string;
};

const GEMINI_MODEL_MAX_ATTEMPTS = 2;
const GEMINI_RATE_LIMIT_MAX_ROUNDS = 3;
const GEMINI_RETRY_BASE_MS = 1_000;
const MODEL_FALLBACK_HTTP_STATUSES = new Set([502, 503, 504]);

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

	const joinedRaw = textParts.join("\n");
	const joined = joinedRaw.trim();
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

const delayMs = (ms: number): Promise<void> =>
	new Promise((resolve) => {
		setTimeout(resolve, ms);
	});

const isTimeoutError = (error: unknown): boolean => {
	const isErrorInstance = error instanceof Error;
	if (!isErrorInstance) {
		return false;
	}

	const isAbortName = error.name === "AbortError";
	const isTimeoutName = error.name === "TimeoutError";
	return isAbortName || isTimeoutName;
};

const isRateLimitError = (error: unknown): error is AiError => {
	const isAiError = error instanceof AiError;
	if (!isAiError) {
		return false;
	}
	const isRateLimitedCode = error.code === AI_ERROR_CODE.RATE_LIMITED;
	const isRateLimitedStatus = error.statusCode === HTTP_STATUS_RATE_LIMIT;
	return isRateLimitedCode || isRateLimitedStatus;
};

const isModelRetryableError = (error: unknown): boolean => {
	const isAiError = error instanceof AiError;
	if (!isAiError) {
		return false;
	}
	const isTimeoutCode = error.code === AI_ERROR_CODE.TIMEOUT;
	const statusCode = error.statusCode;
	const hasStatusCode = statusCode !== undefined;
	const isFallbackStatus =
		hasStatusCode && MODEL_FALLBACK_HTTP_STATUSES.has(statusCode);
	return isTimeoutCode || isFallbackStatus;
};

const resolveApiKeys = (config: TGeminiProviderConfig): readonly string[] => {
	const rawSingleKey = config.apiKey ?? "";
	const hasSingleKey = rawSingleKey.length > 0;
	const splitSingleKeys = hasSingleKey ? rawSingleKey.split(",") : [];
	const extraKeys = config.apiKeys ?? [];
	const combinedKeys = [...splitSingleKeys, ...extraKeys];
	const uniqueKeys = new Set<string>();
	for (const rawKey of combinedKeys) {
		const trimmedKey = rawKey.trim();
		const hasKey = trimmedKey.length > 0;
		if (hasKey) {
			uniqueKeys.add(trimmedKey);
		}
	}
	return Array.from(uniqueKeys);
};

const resolveCandidateModels = (
	config: TGeminiProviderConfig,
): readonly string[] => {
	const rawModel = config.model ?? GEMINI_DEFAULT_MODEL;
	const trimmedPrimary = rawModel.trim();
	const hasPrimary = trimmedPrimary.length > 0;
	const primaryModel = hasPrimary ? trimmedPrimary : GEMINI_DEFAULT_MODEL;
	const fallbackModels = config.fallbackModels ?? GEMINI_FALLBACK_MODELS;
	const combinedModels = [primaryModel, ...fallbackModels];
	const uniqueModels = new Set<string>();
	for (const candidateModel of combinedModels) {
		const trimmedModel = candidateModel.trim();
		const hasModel = trimmedModel.length > 0;
		if (hasModel) {
			uniqueModels.add(trimmedModel);
		}
	}
	return Array.from(uniqueModels);
};

const readResponseTextSafe = async (response: Response): Promise<string> => {
	try {
		return await response.text();
	} catch (readError) {
		const isErrorInstance = readError instanceof Error;
		return isErrorInstance ? readError.message : "";
	}
};

export const createGeminiProvider = (
	config: TGeminiProviderConfig,
): TAiProvider => {
	const apiKeys = resolveApiKeys(config);
	const isMissingKeys = apiKeys.length === 0;
	if (isMissingKeys) {
		throw new AiError(
			AI_ERROR_CODE.MISSING_API_KEY,
			"Gemini API key is required and cannot be empty",
		);
	}

	const candidateModels = resolveCandidateModels(config);
	const rawBaseUrl = config.baseUrl ?? GEMINI_DEFAULT_BASE_URL;
	const baseUrl = rawBaseUrl.replace(/\/+$/, "");
	const timeoutMs = config.timeoutMs ?? DEFAULT_AI_TIMEOUT_MS;
	const fetchImplementation = config.fetchFn ?? fetch;
	let activeKeyIndex = 0;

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

		const responseJsonSchema = z.toJSONSchema(input.schema);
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
				responseJsonSchema,
				temperature: input.temperature ?? DEFAULT_AI_TEMPERATURE,
			},
		};

		const serializedBody = JSON.stringify(requestBody);

		const executeRequest = async (
			params: TGeminiRequestParams,
		): Promise<TGeminiApiResponse> => {
			const timeoutSignal = AbortSignal.timeout(timeoutMs);
			const endpoint = `${baseUrl}/models/${params.model}:generateContent`;

			let response: Response;
			try {
				response = await fetchImplementation(endpoint, {
					method: HTTP_METHOD_POST,
					headers: {
						[CONTENT_TYPE_HEADER]: MIME_TYPE.JSON,
						[GEMINI_API_KEY_HEADER]: params.apiKey,
					},
					body: params.serializedBody,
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
				const errorText = await readResponseTextSafe(response);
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

			try {
				return (await response.json()) as TGeminiApiResponse;
			} catch {
				throw new AiError(
					AI_ERROR_CODE.INVALID_RESPONSE,
					"Gemini response body is not valid JSON",
				);
			}
		};

		const executeWithKeyRotation = async (
			model: string,
		): Promise<TGeminiApiResponse> => {
			let lastRateLimitError: AiError | null = null;
			for (let round = 1; round <= GEMINI_RATE_LIMIT_MAX_ROUNDS; round += 1) {
				for (let offset = 0; offset < apiKeys.length; offset += 1) {
					const fallbackKey = apiKeys[0] ?? "";
					const currentKey = apiKeys[activeKeyIndex] ?? fallbackKey;
					try {
						return await executeRequest({
							model,
							apiKey: currentKey,
							serializedBody,
						});
					} catch (error) {
						const isRateLimited = isRateLimitError(error);
						if (isRateLimited) {
							lastRateLimitError = error;
							activeKeyIndex = (activeKeyIndex + 1) % apiKeys.length;
							continue;
						}
						throw error;
					}
				}

				const hasRemainingRounds = round < GEMINI_RATE_LIMIT_MAX_ROUNDS;
				if (hasRemainingRounds) {
					const backoffMs = GEMINI_RETRY_BASE_MS * 2 ** (round - 1);
					await delayMs(backoffMs);
				}
			}

			const hasLastRateLimitError = !!lastRateLimitError;
			if (hasLastRateLimitError) {
				throw lastRateLimitError;
			}

			throw new AiError(
				AI_ERROR_CODE.RATE_LIMITED,
				"Gemini API rate limit exceeded",
				HTTP_STATUS_RATE_LIMIT,
			);
		};

		const executeWithModelFallback = async (): Promise<TGeminiApiResponse> => {
			let lastModelError: unknown = null;
			for (
				let modelIndex = 0;
				modelIndex < candidateModels.length;
				modelIndex += 1
			) {
				const model = candidateModels[modelIndex] ?? GEMINI_DEFAULT_MODEL;
				const isLastModel = modelIndex === candidateModels.length - 1;

				for (
					let attempt = 1;
					attempt <= GEMINI_MODEL_MAX_ATTEMPTS;
					attempt += 1
				) {
					try {
						return await executeWithKeyRotation(model);
					} catch (error) {
						const isRetryable = isModelRetryableError(error);
						if (!isRetryable) {
							throw error;
						}

						lastModelError = error;
						const hasRemainingAttempts = attempt < GEMINI_MODEL_MAX_ATTEMPTS;
						if (hasRemainingAttempts) {
							const backoffMs = GEMINI_RETRY_BASE_MS * 2 ** (attempt - 1);
							await delayMs(backoffMs);
							continue;
						}

						if (!isLastModel) {
							break;
						}

						throw error;
					}
				}
			}

			const hasLastModelError = lastModelError !== null;
			if (hasLastModelError) {
				throw lastModelError;
			}

			throw new AiError(
				AI_ERROR_CODE.REQUEST_FAILED,
				"Gemini request failed after retries",
			);
		};

		const rawPayload = await executeWithModelFallback();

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
			const issueStrings = validation.error.issues.map(
				(issue) => `${issue.path.join(".")}: ${issue.message}`,
			);
			const formattedIssues = issueStrings.join("; ");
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
