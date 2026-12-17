import { ALLOWED_URL_PROTOCOLS } from "./constants.ts";

const LATEX_ESCAPE_MAP: Readonly<Record<string, string>> = {
	"\\": "\\textbackslash{}",
	"{": "\\{",
	"}": "\\}",
	$: "\\$",
	"&": "\\&",
	"#": "\\#",
	_: "\\_",
	"%": "\\%",
	"~": "\\textasciitilde{}",
	"^": "\\textasciicircum{}",
};

const LATEX_SPECIAL_PATTERN = /[\\{}$&#_%~^]/g;
const SCHEME_PATTERN = /^[a-zA-Z][a-zA-Z\d+.-]*:/;
const URL_ESCAPE_PATTERN = /[\\%#{}]/g;

const stripControlCharacters = (rawText: string): string => {
	const characters: string[] = [];
	for (const character of rawText) {
		const code = character.charCodeAt(0);
		const isLowControl = code >= 0 && code <= 8;
		const isMidControl = code === 11 || code === 12;
		const isHighControl = code >= 14 && code <= 31;
		const isDeleteControl = code === 127;
		const isDisallowed =
			isLowControl || isMidControl || isHighControl || isDeleteControl;
		if (!isDisallowed) {
			characters.push(character);
		}
	}
	return characters.join("");
};

const URL_ESCAPE_MAP: Readonly<Record<string, string>> = {
	"\\": "%5C",
	"%": "\\%",
	"#": "\\#",
	"{": "%7B",
	"}": "%7D",
};

export const escapeLatex = (rawText: string): string => {
	const cleaned = stripControlCharacters(rawText);
	return cleaned.replace(
		LATEX_SPECIAL_PATTERN,
		(matched): string => LATEX_ESCAPE_MAP[matched] ?? matched,
	);
};

export const sanitizeUrl = (rawUrl: string): string | null => {
	const trimmed = rawUrl.trim();
	const isEmpty = trimmed.length === 0;
	if (isEmpty) {
		return null;
	}

	const hasScheme = SCHEME_PATTERN.test(trimmed);
	const candidate = hasScheme ? trimmed : `https://${trimmed}`;

	try {
		const parsed = new URL(candidate);
		const isAllowedProtocol = ALLOWED_URL_PROTOCOLS.includes(parsed.protocol);
		if (!isAllowedProtocol) {
			return null;
		}
		const href = parsed.href;
		return href.replace(
			URL_ESCAPE_PATTERN,
			(matched): string => URL_ESCAPE_MAP[matched] ?? matched,
		);
	} catch {
		return null;
	}
};
