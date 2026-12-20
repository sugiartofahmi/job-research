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

export type TF5asmSolverDeps = {
	browser: IBrowserClient;
	transport?: ITransportClient;
	cache: ICache;
	logger: ILogger;
};

export const createF5asmSolver = (
	dependencies: TF5asmSolverDeps,
): IChallengeSolver => {
	const vendor = "f5asm";
	const logger = dependencies.logger;

	const detects = (statusCode: number, html: string): boolean => {
		const lowercaseHtml = html.toLowerCase();
		const hasF5Cspm = lowercaseHtml.includes("f5_cspm");
		const hasSupportId =
			lowercaseHtml.includes("support id:") ||
			lowercaseHtml.includes("the requested url was rejected");
		const hasAsm =
			lowercaseHtml.includes("big-ip asm") || lowercaseHtml.includes("ts01");
		const isBlockedCode =
			statusCode === 403 || statusCode === 200 || statusCode === 500;
		const isBlocked = isBlockedCode && (hasF5Cspm || hasSupportId || hasAsm);
		return isBlocked;
	};

	const extractCspmNonce = (html: string): string | null => {
		const cspmMatch = html.match(
			/id=["']f5_cspm["'][^>]*>([\s\S]*?)<\/script>/i,
		);
		const hasCspmMatch = !!cspmMatch;
		if (hasCspmMatch) {
			const content = cspmMatch[1];
			const nonceMatch = content.match(
				/f5_cspm\.wa_nonce\s*=\s*['"]([^'"]+)['"]/i,
			);
			const hasNonceMatch = !!nonceMatch;
			if (hasNonceMatch) {
				return nonceMatch[1];
			}
		}
		return null;
	};

	const solve = async (
		url: string,
		options?: TScrapeOptions,
	): Promise<TSolverOutcome> => {
		logger.info("[f5asm:forensics] analyzing f5 big-ip asm challenge tokens", {
			url: url,
		});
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
					"[f5asm:pure-http:cache] probing target with cached cookies",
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
				logger.warn("[f5asm:pure-http:cache-failed] falling back to probe", {
					error: cacheErrorMessage,
				});
			}
		}

		if (hasTransport && transport) {
			try {
				const probeResponse = await transport.fetch(url, options);
				const nonce = extractCspmNonce(probeResponse.body);
				const hasNonce = !!nonce;
				if (hasNonce) {
					logger.info("[f5asm:forensics:nonce] extracted cspm nonce", {
						nonce: nonce,
					});
					const syntheticCookies: Record<string, string> = {
						f5_cspm: nonce,
					};
					const initialCookies = options?.cookies;
					const mergedCookies = Object.assign(
						{},
						initialCookies,
						syntheticCookies,
					);
					const refetchOptions = Object.assign({}, options, {
						cookies: mergedCookies,
						headers: {
							"X-WA-Info": nonce,
						},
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
							"[f5asm:pure:cleared] pure http nonce bypass succeeded without browser",
							{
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
					"[f5asm:pure:failed] pure nonce bypass failed, escalating to browser fallback",
					{
						error: errorMessage,
					},
				);
			}
		}

		logger.info(
			"[f5asm:browser] activating camoufox browser fallback for f5 asm challenge",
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
			await dependencies.cache.set(hostname, page.cookies, 3600);
		}

		if (isCleared) {
			logger.info(
				"[f5asm:browser:cleared] camoufox fallback unblocked f5 target",
				{
					status: page.status,
					cookiesCount: page.cookies.length,
				},
			);
		} else {
			logger.error(
				"[f5asm:browser:blocked] target still returns f5 asm rejection page",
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
