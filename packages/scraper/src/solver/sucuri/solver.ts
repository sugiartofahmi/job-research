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

export type TSucuriSolverDeps = {
	browser: IBrowserClient;
	transport?: ITransportClient;
	cache: ICache;
	logger: ILogger;
};

export type TParsedCookiePair = {
	cookieName: string;
	cookieValue: string;
};

const splitConcatenationParts = (expression: string): string[] => {
	const parts: string[] = [];
	let current = "";
	let activeQuote = "";
	let parenDepth = 0;

	for (let index = 0; index < expression.length; index += 1) {
		const character = expression[index];
		const isInsideQuote = activeQuote.length > 0;
		if (isInsideQuote) {
			current += character;
			const isMatchingQuote = character === activeQuote;
			const previousCharacter = index > 0 ? expression[index - 1] : "";
			const isEscaped = previousCharacter === "\\";
			const isClosingQuote = isMatchingQuote && !isEscaped;
			if (isClosingQuote) {
				activeQuote = "";
			}
			continue;
		}

		const isQuoteStart = character === "'" || character === '"';
		if (isQuoteStart) {
			activeQuote = character;
			current += character;
			continue;
		}

		const isOpenParen = character === "(";
		if (isOpenParen) {
			parenDepth += 1;
			current += character;
			continue;
		}

		const isCloseParen = character === ")" && parenDepth > 0;
		if (isCloseParen) {
			parenDepth -= 1;
			current += character;
			continue;
		}

		const isTopLevelPlus = character === "+" && parenDepth === 0;
		if (isTopLevelPlus) {
			const trimmedPart = current.trim();
			parts.push(trimmedPart);
			current = "";
			continue;
		}

		current += character;
	}

	const trimmedTail = current.trim();
	const hasTail = trimmedTail.length > 0;
	if (hasTail) {
		parts.push(trimmedTail);
	}
	return parts;
};

const evaluateStringAtom = (atom: string): string => {
	const fromCharCodeMatch = atom.match(/^String\.fromCharCode\(([^)]+)\)$/i);
	const hasFromCharCode = !!fromCharCodeMatch;
	if (hasFromCharCode) {
		const rawArguments = fromCharCodeMatch[1];
		const codeParts = rawArguments.split(",");
		let output = "";
		for (const rawCode of codeParts) {
			const trimmedCode = rawCode.trim();
			const numericValue = Number(trimmedCode);
			const isFiniteCode = Number.isFinite(numericValue);
			if (isFiniteCode) {
				output += String.fromCharCode(numericValue);
			}
		}
		return output;
	}

	const atobMatch = atom.match(/^atob\(\s*(['"])([^'"]*)\1\s*\)$/i);
	const hasAtob = !!atobMatch;
	if (hasAtob) {
		const base64Text = atobMatch[2];
		const decodedBuffer = Buffer.from(base64Text, "base64");
		const decodedText = decodedBuffer.toString("utf8");
		return decodedText;
	}

	const sliceMatch = atom.match(
		/^(['"])((?:\\.|(?!\1).)*)\1\.(slice|substr|charAt)\(\s*(-?\d+)(?:\s*,\s*(-?\d+))?\s*\)$/,
	);
	const hasSliceMatch = !!sliceMatch;
	if (hasSliceMatch) {
		const baseText = sliceMatch[2];
		const methodName = sliceMatch[3];
		const firstArgument = Number.parseInt(sliceMatch[4], 10);
		const rawSecondArgument = sliceMatch[5];
		const hasSecondArgument = typeof rawSecondArgument === "string";

		const isCharAt = methodName === "charAt";
		if (isCharAt) {
			return baseText.charAt(firstArgument);
		}
		const isSubstr = methodName === "substr";
		if (isSubstr) {
			if (hasSecondArgument) {
				const lengthArgument = Number.parseInt(rawSecondArgument, 10);
				const endIndex = firstArgument + lengthArgument;
				return baseText.slice(firstArgument, endIndex);
			}
			return baseText.slice(firstArgument);
		}
		if (hasSecondArgument) {
			const secondArgument = Number.parseInt(rawSecondArgument, 10);
			return baseText.slice(firstArgument, secondArgument);
		}
		return baseText.slice(firstArgument);
	}

	const literalMatch = atom.match(/^(['"])((?:\\.|(?!\1).)*)\1$/);
	const hasLiteral = !!literalMatch;
	if (hasLiteral) {
		return literalMatch[2];
	}

	return "";
};

const evaluateDeterministicStringExpression = (expression: string): string => {
	const parts = splitConcatenationParts(expression);
	let combined = "";
	for (const part of parts) {
		const evaluated = evaluateStringAtom(part);
		combined += evaluated;
	}
	return combined;
};

const extractCookiePairFromText = (text: string): TParsedCookiePair | null => {
	const directMatch = text.match(
		/(sucuri_cloudproxy_uuid_[a-zA-Z0-9]+)=([a-zA-Z0-9_-]+)/i,
	);
	const hasDirectMatch = !!directMatch;
	if (hasDirectMatch) {
		return {
			cookieName: directMatch[1].trim(),
			cookieValue: directMatch[2].trim(),
		};
	}

	const cookieAssignMatch = text.match(/document\.cookie\s*=\s*([^;\n]+)/i);
	const hasCookieAssign = !!cookieAssignMatch;
	if (hasCookieAssign) {
		const rawExpression = cookieAssignMatch[1].trim();
		const evaluatedCookie =
			evaluateDeterministicStringExpression(rawExpression);
		const evaluatedMatch = evaluatedCookie.match(
			/(sucuri_cloudproxy_uuid_[a-zA-Z0-9]+)=([a-zA-Z0-9_-]+)/i,
		);
		const hasEvaluatedMatch = !!evaluatedMatch;
		if (hasEvaluatedMatch) {
			return {
				cookieName: evaluatedMatch[1].trim(),
				cookieValue: evaluatedMatch[2].trim(),
			};
		}
	}

	return null;
};

export const parseSucuriCookie = (html: string): TParsedCookiePair | null => {
	const scriptRegex = /<script[^>]*>([\s\S]*?)<\/script>/gi;
	const matchIterator = html.matchAll(scriptRegex);
	const matches = Array.from(matchIterator);

	for (const matchItem of matches) {
		const scriptCode = matchItem[1];
		const directResult = extractCookiePairFromText(scriptCode);
		const hasDirectResult = !!directResult;
		if (hasDirectResult) {
			return directResult;
		}

		const base64AssignMatch = scriptCode.match(
			/\bS\s*=\s*(['"])([A-Za-z0-9+/=\s]+)\1/,
		);
		const hasBase64Assign = !!base64AssignMatch;
		if (hasBase64Assign) {
			const compactBase64 = base64AssignMatch[2].replace(/\s+/g, "");
			const decodedBuffer = Buffer.from(compactBase64, "base64");
			const decodedScript = decodedBuffer.toString("utf8");
			const decodedResult = extractCookiePairFromText(decodedScript);
			const hasDecodedResult = !!decodedResult;
			if (hasDecodedResult) {
				return decodedResult;
			}
		}
	}

	return null;
};

export const createSucuriSolver = (
	dependencies: TSucuriSolverDeps,
): IChallengeSolver => {
	const vendor = "sucuri";
	const logger = dependencies.logger;

	const detects = (statusCode: number, html: string): boolean => {
		const lowercaseHtml = html.toLowerCase();
		const hasSucuriScript = lowercaseHtml.includes("sucuri_cloudproxy_uuid");
		const hasSucuriText = lowercaseHtml.includes("sucuri cloudproxy");
		const isBlockedCode =
			statusCode === 403 || statusCode === 503 || statusCode === 200;
		const isBlocked = isBlockedCode && (hasSucuriScript || hasSucuriText);
		return isBlocked;
	};

	const solve = async (
		url: string,
		options?: TScrapeOptions,
	): Promise<TSolverOutcome> => {
		logger.info(
			"[sucuri:forensics] dissecting cloudproxy javascript challenge payload",
			{
				url: url,
			},
		);
		const parsedUrl = new URL(url);
		const hostname = parsedUrl.hostname;

		const transport = dependencies.transport;
		const hasTransport = !!transport;
		const cachedCookies = await dependencies.cache.get(hostname);
		const hasCachedCookies = !!cachedCookies && hasTransport;
		if (hasCachedCookies && transport) {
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
					"[sucuri:pure-http:cache] probing target with cached cookies",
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
				logger.warn("[sucuri:pure-http:cache-failed] falling back to probe", {
					error: cacheErrorMessage,
				});
			}
		}

		if (hasTransport && transport) {
			try {
				const probeResponse = await transport.fetch(url, options);
				const solvedCookie = parseSucuriCookie(probeResponse.body);
				const hasSolvedCookie = !!solvedCookie;
				if (hasSolvedCookie) {
					const cookieMap: Record<string, string> = {
						[solvedCookie.cookieName]: solvedCookie.cookieValue,
					};
					const initialCookies = options?.cookies;
					const mergedCookies = Object.assign({}, initialCookies, cookieMap);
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
						logger.info(
							"[sucuri:pure:cleared] pure http bypass succeeded via deterministic cookie parser",
							{
								cookieName: solvedCookie.cookieName,
								bytes: refetchResponse.body.length,
							},
						);
						const cookieItems = Object.entries(mergedCookies).map(
							([name, value]) => ({
								name: name,
								value: value,
								domain: hostname,
								path: "/",
							}),
						);
						await dependencies.cache.set(hostname, cookieItems, 86400);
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
					"[sucuri:pure:failed] pure bypass failed, escalating to browser fallback",
					{
						error: errorMessage,
					},
				);
			}
		}

		logger.info(
			"[sucuri:browser] activating camoufox browser fallback for clearance hydration",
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
		const hasPageCookies = page.cookies.length > 0;
		const hasCacheableCookies = hasPageCookies && isCleared;
		if (hasCacheableCookies) {
			await dependencies.cache.set(hostname, page.cookies, 86400);
		}

		if (isCleared) {
			logger.info(
				"[sucuri:browser:cleared] camoufox fallback successfully unblocked target",
				{
					cookiesCount: page.cookies.length,
					status: page.status,
				},
			);
		} else {
			logger.error(
				"[sucuri:browser:blocked] target still returns sucuri block page after browser hydration",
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
