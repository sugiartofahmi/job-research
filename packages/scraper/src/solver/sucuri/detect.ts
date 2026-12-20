import { type TDetectionContext, matchAnyPattern } from "../../domain/index.ts";

export const SUCURI_PATTERNS = [
	/sucuri_cloudproxy_uuid/i,
	/sucuri cloudproxy/i,
	/sucuri_cloudproxy_uuid/i,
	/sucuri\.net/i,
];

export const detectSucuriBlocked = (context: TDetectionContext): boolean => {
	const sucuriIdHeader = context.normalizedHeaders["x-sucuri-id"];
	const hasSucuriIdHeader = !!sucuriIdHeader;
	const sucuriCacheHeader = context.normalizedHeaders["x-sucuri-cache"];
	const hasSucuriCacheHeader = !!sucuriCacheHeader;
	const hasSucuriHeader = hasSucuriIdHeader || hasSucuriCacheHeader;
	const hasSucuriPattern = matchAnyPattern(SUCURI_PATTERNS, context.html);
	const isBlocked = hasSucuriPattern || hasSucuriHeader;
	return isBlocked;
};
