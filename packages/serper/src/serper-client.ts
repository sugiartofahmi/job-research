import {
	ABORT_ERROR_NAME,
	CONTENT_TYPE_HEADER,
	HTTP_METHOD_POST,
	HTTP_STATUS_BAD_REQUEST,
	HTTP_STATUS_FORBIDDEN,
	HTTP_STATUS_RATE_LIMIT,
	HTTP_STATUS_UNAUTHORIZED,
	MIME_JSON,
	SERPER_API_KEY_HEADER,
	SERPER_DEFAULT_ENDPOINT,
	SERPER_DEFAULT_NUM_RESULTS,
	SERPER_DEFAULT_TIMEOUT_MS,
	SERPER_ERROR_CODE,
	SITE_QUERY_PREFIX,
	SITE_QUERY_SEPARATOR,
	TIMEOUT_ERROR_NAME,
	type TSerperErrorCode,
} from "./constants.ts";
import { SerperError } from "./errors.ts";
import type {
	TSerperClient,
	TSerperResultItem,
	TSerperSearchInput,
	TSerperSearchResult,
} from "./types.ts";
import { tryNormalizeUrl } from "./url-normalizer.ts";

export type TSerperClientConfig = {
	apiKey: string;
	endpoint?: string;
	timeoutMs?: number;
	fetchFn?: typeof fetch;
};

const isPlainRecord = (value: unknown): value is Record<string, unknown> => {
	const isObject = typeof value === "object";
	const isNotNull = value !== null;
	const isNotArray = !Array.isArray(value);
	return isObject && isNotNull && isNotArray;
};

const buildSearchQuery = (
	baseQuery: string,
	sites?: readonly string[],
): string => {
	const trimmedQuery = baseQuery.trim();
	const siteList = sites ?? [];
	const hasSites = siteList.length > 0;
	if (!hasSites) {
		return trimmedQuery;
	}

	const siteClauses = siteList
		.map((site) => site.trim())
		.filter((site) => site.length > 0)
		.map((site) => `${SITE_QUERY_PREFIX}${site}`);

	const hasValidClauses = siteClauses.length > 0;
	if (!hasValidClauses) {
		return trimmedQuery;
	}

	const hasMultipleClauses = siteClauses.length > 1;
	const joinedSites = siteClauses.join(SITE_QUERY_SEPARATOR);
	const siteGroup = hasMultipleClauses ? `(${joinedSites})` : siteClauses[0];
	return `${trimmedQuery} ${siteGroup}`;
};

const buildResponseError = async (response: Response): Promise<SerperError> => {
	let errorCode: TSerperErrorCode = SERPER_ERROR_CODE.REQUEST_FAILED;
	const isBadRequest = response.status === HTTP_STATUS_BAD_REQUEST;
	const isUnauthorized = response.status === HTTP_STATUS_UNAUTHORIZED;
	const isForbidden = response.status === HTTP_STATUS_FORBIDDEN;
	const isAuthFailure = isUnauthorized || isForbidden;
	const isRateLimited = response.status === HTTP_STATUS_RATE_LIMIT;

	if (isBadRequest) {
		errorCode = SERPER_ERROR_CODE.BAD_REQUEST;
	} else if (isAuthFailure) {
		errorCode = SERPER_ERROR_CODE.UNAUTHORIZED;
	} else if (isRateLimited) {
		errorCode = SERPER_ERROR_CODE.RATE_LIMITED;
	}

	let rawText: string;
	try {
		rawText = await response.text();
	} catch (readError) {
		const isReadError = readError instanceof Error;
		const readErrorMessage = isReadError
			? readError.message
			: String(readError);
		rawText = `Failed to read response body: ${readErrorMessage}`;
	}

	const fallbackMessage = `Serper API returned HTTP ${response.status}`;
	const contentType = response.headers.get(CONTENT_TYPE_HEADER) ?? "";
	const isJsonContent = contentType.includes(MIME_JSON);
	if (!isJsonContent) {
		return new SerperError(
			errorCode,
			fallbackMessage,
			response.status,
			rawText,
		);
	}

	try {
		const parsed: unknown = JSON.parse(rawText);
		const isRecord = isPlainRecord(parsed);
		if (!isRecord) {
			return new SerperError(
				errorCode,
				fallbackMessage,
				response.status,
				rawText,
			);
		}

		const extractedMessage =
			typeof parsed.message === "string" ? parsed.message.trim() : "";
		const hasExtractedMessage = extractedMessage.length > 0;
		const finalMessage = hasExtractedMessage
			? extractedMessage
			: fallbackMessage;
		return new SerperError(errorCode, finalMessage, response.status, rawText);
	} catch (parseError) {
		const isParseError = parseError instanceof Error;
		const parseErrorMessage = isParseError
			? parseError.message
			: String(parseError);
		const combinedDetails = `${rawText} (JSON parse error: ${parseErrorMessage})`;
		return new SerperError(
			errorCode,
			fallbackMessage,
			response.status,
			combinedDetails,
		);
	}
};

const parseOrganicItems = (
	parsedJson: unknown,
	statusCode: number,
): readonly TSerperResultItem[] => {
	const isValidRoot = isPlainRecord(parsedJson);
	if (!isValidRoot) {
		throw new SerperError(
			SERPER_ERROR_CODE.INVALID_RESPONSE,
			"Serper response body must be a JSON object",
			statusCode,
		);
	}

	const organicValue = parsedJson.organic;
	const isOrganicArray = Array.isArray(organicValue);
	if (!isOrganicArray) {
		return [];
	}

	const seenUrls = new Set<string>();
	const items: TSerperResultItem[] = [];

	for (const entry of organicValue) {
		const isRecord = isPlainRecord(entry);
		if (!isRecord) {
			continue;
		}

		const rawLink = typeof entry.link === "string" ? entry.link.trim() : "";
		const hasLink = rawLink.length > 0;
		if (!hasLink) {
			continue;
		}

		const normalizedEntry = tryNormalizeUrl(rawLink);
		const hasNormalizedEntry = !!normalizedEntry;
		if (!hasNormalizedEntry) {
			continue;
		}

		const isDuplicate = seenUrls.has(normalizedEntry.url);
		if (isDuplicate) {
			continue;
		}

		seenUrls.add(normalizedEntry.url);
		const nextPosition = items.length + 1;
		const position =
			typeof entry.position === "number" && Number.isFinite(entry.position)
				? entry.position
				: nextPosition;
		const title = typeof entry.title === "string" ? entry.title.trim() : "";
		const snippet =
			typeof entry.snippet === "string" ? entry.snippet.trim() : "";

		items.push({
			position,
			title,
			url: normalizedEntry.url,
			domain: normalizedEntry.domain,
			snippet,
		});
	}

	return items;
};

export const createSerperClient = (
	config: TSerperClientConfig,
): TSerperClient => {
	const trimmedApiKey = config.apiKey.trim();
	const isMissingApiKey = trimmedApiKey.length === 0;
	if (isMissingApiKey) {
		throw new SerperError(
			SERPER_ERROR_CODE.MISSING_API_KEY,
			"Serper API key is required and cannot be empty",
		);
	}

	const endpoint = config.endpoint ?? SERPER_DEFAULT_ENDPOINT;
	const timeoutMs = config.timeoutMs ?? SERPER_DEFAULT_TIMEOUT_MS;
	const fetchImplementation = config.fetchFn ?? fetch;

	const search = async (
		input: TSerperSearchInput,
	): Promise<TSerperSearchResult> => {
		const builtQuery = buildSearchQuery(input.query, input.sites);
		const requestPayload: Record<string, unknown> = {
			q: builtQuery,
			num: input.numResults ?? SERPER_DEFAULT_NUM_RESULTS,
		};

		const trimmedLocation = (input.location ?? "").trim();
		const hasLocation = trimmedLocation.length > 0;
		if (hasLocation) {
			requestPayload.location = trimmedLocation;
		}

		const trimmedDateRange = (input.dateRange ?? "").trim();
		const hasDateRange = trimmedDateRange.length > 0;
		if (hasDateRange) {
			requestPayload.tbs = trimmedDateRange;
		}

		const trimmedGl = (input.gl ?? "").trim();
		const hasGl = trimmedGl.length > 0;
		if (hasGl) {
			requestPayload.gl = trimmedGl;
		}

		const trimmedHl = (input.hl ?? "").trim();
		const hasHl = trimmedHl.length > 0;
		if (hasHl) {
			requestPayload.hl = trimmedHl;
		}

		const serializedBody = JSON.stringify(requestPayload);
		const timeoutSignal = AbortSignal.timeout(timeoutMs);

		let response: Response;
		try {
			response = await fetchImplementation(endpoint, {
				method: HTTP_METHOD_POST,
				headers: {
					[CONTENT_TYPE_HEADER]: MIME_JSON,
					[SERPER_API_KEY_HEADER]: trimmedApiKey,
				},
				body: serializedBody,
				signal: timeoutSignal,
			});
		} catch (error) {
			const isErrorInstance = error instanceof Error;
			const errorMessage = isErrorInstance ? error.message : String(error);
			const isAbortName = isErrorInstance && error.name === ABORT_ERROR_NAME;
			const isTimeoutName =
				isErrorInstance && error.name === TIMEOUT_ERROR_NAME;
			const isTimedOut = isAbortName || isTimeoutName;

			if (isTimedOut) {
				throw new SerperError(
					SERPER_ERROR_CODE.TIMEOUT,
					`Serper request timed out after ${timeoutMs}ms`,
					undefined,
					errorMessage,
				);
			}

			throw new SerperError(
				SERPER_ERROR_CODE.REQUEST_FAILED,
				`Serper request failed: ${errorMessage}`,
				undefined,
				errorMessage,
			);
		}

		const isOkResponse = response.ok;
		if (!isOkResponse) {
			throw await buildResponseError(response);
		}

		let parsedJson: unknown;
		try {
			parsedJson = await response.json();
		} catch (parseError) {
			const isParseError = parseError instanceof Error;
			const parseErrorMessage = isParseError
				? parseError.message
				: String(parseError);
			throw new SerperError(
				SERPER_ERROR_CODE.INVALID_RESPONSE,
				"Serper response body is not valid JSON",
				response.status,
				parseErrorMessage,
			);
		}

		const items = parseOrganicItems(parsedJson, response.status);
		return {
			query: builtQuery,
			items,
		};
	};

	return { search };
};
