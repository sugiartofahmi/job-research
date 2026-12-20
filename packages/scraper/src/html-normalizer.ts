import { load, type CheerioAPI } from "cheerio";
import TurndownService from "turndown";
import {
	JSON_LD_SCRIPT_SELECTOR,
	MAILTO_LINK_SELECTOR,
	MAILTO_PREFIX,
	MAIN_CONTENT_SELECTORS,
	NOISE_ELEMENT_SELECTORS,
	NORMALIZER_MAX_MARKDOWN_CHARS,
	NORMALIZER_MIN_MAIN_TEXT_CHARS,
} from "./constants.ts";
import type { TNormalizedPage } from "./types.ts";

export type THtmlNormalizeOptions = {
	maxChars?: number;
};

const isRecordObject = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null && !Array.isArray(value);

const collectJsonLdRecords = (
	value: unknown,
	items: Record<string, unknown>[],
): void => {
	const isArrayValue = Array.isArray(value);
	if (isArrayValue) {
		for (const entry of value) {
			collectJsonLdRecords(entry, items);
		}
		return;
	}

	const isObjectValue = isRecordObject(value);
	if (!isObjectValue) {
		return;
	}

	const graphValue = value["@graph"];
	const hasGraph = Array.isArray(graphValue);
	if (hasGraph) {
		for (const graphNode of graphValue) {
			collectJsonLdRecords(graphNode, items);
		}
		return;
	}

	items.push(value);
};

const parseJsonLdScript = (rawText: string): unknown => {
	const startsWithObject = rawText.startsWith("{");
	const startsWithArray = rawText.startsWith("[");
	const looksLikeJson = startsWithObject || startsWithArray;
	if (!looksLikeJson) {
		return null;
	}

	try {
		return JSON.parse(rawText);
	} catch (parseError) {
		void parseError;
		return null;
	}
};

const extractJsonLdItems = (
	document: CheerioAPI,
): readonly Record<string, unknown>[] => {
	const items: Record<string, unknown>[] = [];
	const scriptElements = document(JSON_LD_SCRIPT_SELECTOR).toArray();
	for (const element of scriptElements) {
		const rawText = document(element).text().trim();
		const isEmpty = rawText.length === 0;
		if (isEmpty) {
			continue;
		}

		const parsed = parseJsonLdScript(rawText);
		const hasParsed = parsed !== null;
		if (hasParsed) {
			collectJsonLdRecords(parsed, items);
		}
	}

	return items;
};

const extractMailtoLinks = (document: CheerioAPI): readonly string[] => {
	const seen = new Set<string>();
	const linkElements = document(MAILTO_LINK_SELECTOR).toArray();

	for (const element of linkElements) {
		const rawHref = document(element).attr("href") ?? "";
		const withoutPrefix = rawHref.slice(MAILTO_PREFIX.length);
		const questionIndex = withoutPrefix.indexOf("?");
		const rawAddress =
			questionIndex >= 0
				? withoutPrefix.slice(0, questionIndex)
				: withoutPrefix;
		const normalizedAddress = rawAddress.trim().toLowerCase();
		const isValidEmail =
			normalizedAddress.length > 0 && normalizedAddress.includes("@");
		if (isValidEmail) {
			seen.add(normalizedAddress);
		}
	}

	return Array.from(seen);
};

const selectContentHtml = (document: CheerioAPI): string => {
	for (const selector of MAIN_CONTENT_SELECTORS) {
		const matched = document(selector).first();
		const hasMatched = matched.length > 0;
		if (hasMatched) {
			const plainText = matched.text().trim();
			const isSubstantial = plainText.length >= NORMALIZER_MIN_MAIN_TEXT_CHARS;
			if (isSubstantial) {
				return matched.html() ?? "";
			}
		}
	}

	const bodyElement = document("body");
	const hasBody = bodyElement.length > 0;
	if (hasBody) {
		return bodyElement.html() ?? "";
	}

	return document.root().html() ?? "";
};

const createMarkdownConverter = (): TurndownService =>
	new TurndownService({
		headingStyle: "atx",
		bulletListMarker: "-",
		codeBlockStyle: "fenced",
	});

const cleanMarkdownWhitespace = (
	rawMarkdown: string,
	maxChars: number,
): string => {
	const collapsed = rawMarkdown.replace(/\n{3,}/g, "\n\n").trim();
	const exceedsLimit = collapsed.length > maxChars;
	if (exceedsLimit) {
		return collapsed.slice(0, maxChars).trimEnd();
	}
	return collapsed;
};

export const normalizeHtmlToMarkdown = (
	rawHtml: string,
	options?: THtmlNormalizeOptions,
): TNormalizedPage => {
	const maxChars = options?.maxChars ?? NORMALIZER_MAX_MARKDOWN_CHARS;
	const document = load(rawHtml);

	const pageTitle = document("title").first().text().trim();
	const jsonLdItems = extractJsonLdItems(document);
	const mailtoLinks = extractMailtoLinks(document);

	for (const selector of NOISE_ELEMENT_SELECTORS) {
		document(selector).remove();
	}

	const contentHtml = selectContentHtml(document);
	const converter = createMarkdownConverter();
	const rawMarkdown = converter.turndown(contentHtml);
	const markdown = cleanMarkdownWhitespace(rawMarkdown, maxChars);

	return {
		pageTitle,
		markdown,
		mailtoLinks,
		jsonLdItems,
	};
};
