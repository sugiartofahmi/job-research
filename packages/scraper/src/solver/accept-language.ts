export const extractAcceptLanguageHeader = (
	headers?: Record<string, string>,
): string | undefined => {
	const hasHeaders = !!headers;
	if (hasHeaders) {
		const headerEntries = Object.entries(headers);
		for (const [headerName, headerValue] of headerEntries) {
			const lowerHeaderName = headerName.toLowerCase();
			const isAcceptLanguageHeader = lowerHeaderName === "accept-language";
			if (isAcceptLanguageHeader) {
				const trimmedValue = headerValue.trim();
				const hasNonEmptyHeaderValue = trimmedValue.length > 0;
				if (hasNonEmptyHeaderValue) {
					return trimmedValue;
				}
			}
		}
	}
	return undefined;
};

export const resolveAcceptLanguage = (
	acceptLanguage: string | undefined,
	fallback: string,
): string => {
	const hasAcceptLanguage = !!acceptLanguage;
	if (hasAcceptLanguage) {
		const trimmed = acceptLanguage.trim();
		const hasNonEmptyValue = trimmed.length > 0;
		if (hasNonEmptyValue) {
			return trimmed;
		}
	}
	return fallback;
};
