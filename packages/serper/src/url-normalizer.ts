import {
	ALLOWED_URL_PROTOCOLS,
	SERPER_ERROR_CODE,
	TRACKING_QUERY_PARAMS,
	WWW_HOSTNAME_PREFIX,
} from "./constants.ts";
import { SerperError } from "./errors.ts";

const ROOT_PATH = "/";

export type TNormalizedUrlResult = {
	url: string;
	domain: string;
};

const extractDomainFromHostname = (hostname: string): string => {
	const lowercaseHostname = hostname.toLowerCase();
	const hasWwwPrefix = lowercaseHostname.startsWith(WWW_HOSTNAME_PREFIX);
	return hasWwwPrefix
		? lowercaseHostname.slice(WWW_HOSTNAME_PREFIX.length)
		: lowercaseHostname;
};

const normalizeParsedUrl = (parsed: URL): TNormalizedUrlResult => {
	parsed.hash = "";
	parsed.hostname = parsed.hostname.toLowerCase();

	for (const trackingParam of TRACKING_QUERY_PARAMS) {
		parsed.searchParams.delete(trackingParam);
	}

	parsed.searchParams.sort();

	const hasMultiplePathChars = parsed.pathname.length > 1;
	const endsWithSlash = parsed.pathname.endsWith(ROOT_PATH);
	const hasTrailingSlash = hasMultiplePathChars && endsWithSlash;
	if (hasTrailingSlash) {
		parsed.pathname = parsed.pathname.replace(/\/+$/, "");
	}

	const normalizedUrl = parsed.toString();
	const domain = extractDomainFromHostname(parsed.hostname);
	return { url: normalizedUrl, domain };
};

const parseValidHttpUrl = (rawUrl: string): URL => {
	const trimmed = rawUrl.trim();
	const isEmpty = trimmed.length === 0;
	if (isEmpty) {
		throw new SerperError(SERPER_ERROR_CODE.INVALID_URL, "URL cannot be empty");
	}

	const isValidUrl = URL.canParse(trimmed);
	if (!isValidUrl) {
		throw new SerperError(
			SERPER_ERROR_CODE.INVALID_URL,
			`Invalid URL: ${trimmed}`,
		);
	}

	const parsed = new URL(trimmed);
	const isAllowedProtocol = ALLOWED_URL_PROTOCOLS.includes(parsed.protocol);
	if (!isAllowedProtocol) {
		throw new SerperError(
			SERPER_ERROR_CODE.INVALID_URL,
			`Unsupported URL protocol: ${parsed.protocol}`,
		);
	}

	return parsed;
};

export const tryNormalizeUrl = (
	rawUrl: string,
): TNormalizedUrlResult | null => {
	const trimmed = rawUrl.trim();
	const isEmpty = trimmed.length === 0;
	if (isEmpty) {
		return null;
	}

	const isValidUrl = URL.canParse(trimmed);
	if (!isValidUrl) {
		return null;
	}

	const parsed = new URL(trimmed);
	const isAllowedProtocol = ALLOWED_URL_PROTOCOLS.includes(parsed.protocol);
	if (!isAllowedProtocol) {
		return null;
	}

	return normalizeParsedUrl(parsed);
};

export const normalizeUrl = (rawUrl: string): string => {
	const parsed = parseValidHttpUrl(rawUrl);
	const normalized = normalizeParsedUrl(parsed);
	return normalized.url;
};

export const extractDomainFromUrl = (rawUrl: string): string => {
	const parsed = parseValidHttpUrl(rawUrl);
	return extractDomainFromHostname(parsed.hostname);
};
