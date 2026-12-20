import type {
	IBrowserClient,
	ICache,
	IChallengeSolver,
	ILogger,
	ITransportClient,
	TCookieItem,
	TScrapeOptions,
	TSolverOutcome,
} from "../../domain/index.ts";

export type TImpervaSolverDeps = {
	browser: IBrowserClient;
	transport?: ITransportClient;
	cache: ICache;
	logger: ILogger;
};

export type TImpervaCookiePair = {
	cookieName: string;
	cookieValue: string;
};

const evaluateConcatenatedLiterals = (expression: string): string => {
	const rawParts = expression.split("+");
	let combined = "";
	for (const rawPart of rawParts) {
		const trimmedPart = rawPart.trim();
		const literalMatch = trimmedPart.match(/^(['"])((?:\\.|(?!\1).)*)\1$/);
		const hasLiteral = !!literalMatch;
		if (hasLiteral) {
			combined += literalMatch[2];
		}
	}
	return combined;
};

export const parseImpervaUtmvcCookie = (
	html: string,
): TImpervaCookiePair | null => {
	const scriptRegex = /<script[^>]*>([\s\S]*?)<\/script>/gi;
	const matchIterator = html.matchAll(scriptRegex);
	const matches = Array.from(matchIterator);

	for (const matchItem of matches) {
		const scriptCode = matchItem[1];
		const hasUtmvcReference =
			scriptCode.includes("___utmvc") || scriptCode.includes("_utmvc");
		if (!hasUtmvcReference) {
			continue;
		}

		const directMatch = scriptCode.match(/(_{1,3}utmvc)=([A-Za-z0-9%_./+-]+)/);
		const hasDirectMatch = !!directMatch;
		if (hasDirectMatch) {
			return {
				cookieName: directMatch[1].trim(),
				cookieValue: directMatch[2].trim(),
			};
		}

		const cookieAssignMatch = scriptCode.match(
			/document\.cookie\s*=\s*([^;\n]+)/i,
		);
		const hasCookieAssign = !!cookieAssignMatch;
		if (hasCookieAssign) {
			const rawExpression = cookieAssignMatch[1].trim();
			const evaluated = evaluateConcatenatedLiterals(rawExpression);
			const evaluatedMatch = evaluated.match(
				/(_{1,3}utmvc)=([A-Za-z0-9%_./+-]+)/,
			);
			const hasEvaluatedMatch = !!evaluatedMatch;
			if (hasEvaluatedMatch) {
				return {
					cookieName: evaluatedMatch[1].trim(),
					cookieValue: evaluatedMatch[2].trim(),
				};
			}
		}
	}

	return null;
};

export const createImpervaSolver = (
	dependencies: TImpervaSolverDeps,
): IChallengeSolver => {
	const vendor = "imperva";
	const logger = dependencies.logger;

	const detects = (statusCode: number, html: string): boolean => {
		const lowercaseHtml = html.toLowerCase();
		const hasIncapsula =
			lowercaseHtml.includes("incap_ses") ||
			lowercaseHtml.includes("_visid_incap") ||
			lowercaseHtml.includes("___utmvc") ||
			lowercaseHtml.includes("incapsula");
		const isBlockedCode = statusCode === 403 || statusCode === 200;
		const isBlocked = isBlockedCode && hasIncapsula;
		return isBlocked;
	};

	const solve = async (
		url: string,
		options?: TScrapeOptions,
	): Promise<TSolverOutcome> => {
		logger.info(
			"[imperva:forensics] dissecting incapsula / imperva ___utmvc protocol",
			{
				url: url,
			},
		);
		const parsedUrl = new URL(url);
		const hostname = parsedUrl.hostname;

		const cachedCookies = await dependencies.cache.get(hostname);
		const hasCachedCookies = !!cachedCookies;
		const transport = dependencies.transport;
		const hasTransport = !!transport;
		const isCacheFastPathReady = hasCachedCookies && hasTransport;
		if (isCacheFastPathReady) {
			try {
				const mergedCookies: Record<string, string> = {};
				const optionCookies = options?.cookies;
				const hasOptionCookies = !!optionCookies;
				if (hasOptionCookies) {
					Object.assign(mergedCookies, optionCookies);
				}
				Object.assign(mergedCookies, cachedCookies);

				const cachedFetchOptions: TScrapeOptions = {
					...options,
					cookies: mergedCookies,
				};
				logger.info(
					"[imperva:pure-http:cache] probing target with cached cookies",
					{ url: url },
				);
				const cachedResponse = await transport.fetch(url, cachedFetchOptions);
				const isCachedBlocked = detects(
					cachedResponse.status,
					cachedResponse.body,
				);
				const isCachedStatusOk = cachedResponse.status === 200;
				const isCachedCleared = !isCachedBlocked && isCachedStatusOk;
				if (isCachedCleared) {
					const combinedCookies: Record<string, string> = {};
					Object.assign(combinedCookies, mergedCookies);
					Object.assign(combinedCookies, cachedResponse.cookies);
					const cookieEntries = Object.entries(combinedCookies);
					const clearedCookies: TCookieItem[] = cookieEntries.map(
						([name, value]) => ({
							name: name,
							value: value,
							domain: hostname,
							path: "/",
						}),
					);
					return {
						unblockedHtml: cachedResponse.body,
						cookies: clearedCookies,
						cleared: true,
					};
				}
			} catch (cacheError: unknown) {
				const cacheErrorMessage =
					cacheError instanceof Error ? cacheError.message : String(cacheError);
				logger.warn("[imperva:pure-http:cache-failed] falling back to probe", {
					error: cacheErrorMessage,
				});
			}
		}

		if (hasTransport) {
			try {
				const probeResponse = await transport.fetch(url, options);
				const parsedCookie = parseImpervaUtmvcCookie(probeResponse.body);
				const hasParsedCookie = !!parsedCookie;
				if (hasParsedCookie) {
					logger.info(
						"[imperva:pure:parsed] ___utmvc cookie extracted deterministically",
						{
							cookieName: parsedCookie.cookieName,
						},
					);
					const utmvcMap: Record<string, string> = {
						[parsedCookie.cookieName]: parsedCookie.cookieValue,
					};
					const currentCookies = options?.cookies;
					const mergedCookies = Object.assign({}, currentCookies, utmvcMap);
					const refetchOptions = Object.assign({}, options, {
						cookies: mergedCookies,
					});

					const refetchResponse = await transport.fetch(url, refetchOptions);
					const isStillBlocked = detects(
						refetchResponse.status,
						refetchResponse.body,
					);
					const isOk = refetchResponse.status === 200;
					const isClearedPure = !isStillBlocked && isOk;
					if (isClearedPure) {
						logger.info("[imperva:pure:cleared] pure http bypass succeeded", {
							bytes: refetchResponse.body.length,
						});
						const cookieItems = Object.entries(mergedCookies).map(
							([name, value]) => ({
								name: name,
								value: value,
								domain: hostname,
								path: "/",
							}),
						);
						await dependencies.cache.set(hostname, cookieItems, 3600);
						return {
							unblockedHtml: refetchResponse.body,
							cookies: cookieItems,
							cleared: true,
						};
					}
				}
			} catch (error: unknown) {
				const errorMessage =
					error instanceof Error ? error.message : String(error);
				logger.warn(
					"[imperva:pure:failed] pure bypass failed, escalating to browser fallback",
					{
						error: errorMessage,
					},
				);
			}
		}

		logger.info(
			"[imperva:browser] activating camoufox browser fallback for imperva challenge",
			{
				url: url,
			},
		);
		const isHeadless = options?.headless ?? true;
		const browserOptions = {
			headless: isHeadless,
			timeoutMs: options?.timeoutMs ?? 45000,
			cookies: options?.cookies,
		};
		const page = await dependencies.browser.fetchPage(url, browserOptions);

		const isStillBlocked = detects(page.status, page.html);
		const isCleared = !isStillBlocked;
		const hasCookies = page.cookies.length > 0;
		const hasCacheableCookies = hasCookies && isCleared;
		if (hasCacheableCookies) {
			await dependencies.cache.set(hostname, page.cookies, 3600);
		}

		if (isCleared) {
			logger.info(
				"[imperva:browser:cleared] camoufox fallback unblocked imperva target",
				{
					status: page.status,
					cookiesCount: page.cookies.length,
				},
			);
		} else {
			logger.error(
				"[imperva:browser:blocked] target still returns imperva challenge page",
				undefined,
				{
					status: page.status,
				},
			);
		}

		return {
			unblockedHtml: page.html,
			cookies: page.cookies,
			cleared: isCleared,
		};
	};

	return {
		vendor: vendor,
		detects: detects,
		solve: solve,
	};
};
