import {
	CACHED_USER_AGENT_KEY,
	type IBrowserClient,
	type ICache,
	type IChallengeSolver,
	type ILogger,
	type ITransportClient,
	type TCookieItem,
	type TScrapeOptions,
	type TSolverOutcome,
	resolveUserAgent,
} from "../../domain/index.ts";
import { asInteractablePage } from "../page-types.ts";
import { createVendorDetects } from "../vendor-detect.ts";
import { detectKasadaActive, detectKasadaBlocked } from "./detect.ts";
import {
	extractKasadaHarvestSeed,
	synthesizeKasadaHeaders,
} from "./harvest.ts";

export type TKasadaSolverDeps = {
	browser: IBrowserClient;
	transport?: ITransportClient;
	cache: ICache;
	logger: ILogger;
};

export const createKasadaSolver = (
	dependencies: TKasadaSolverDeps,
): IChallengeSolver => {
	const vendor = "kasada";
	const logger = dependencies.logger;

	const detects = createVendorDetects(detectKasadaBlocked, detectKasadaActive);

	const handleKasadaInteraction = async (rawPage: unknown): Promise<void> => {
		const page = asInteractablePage(rawPage);
		const isPageMissing = !page;
		if (isPageMissing) {
			return;
		}

		const pollStartMs = Date.now();
		let hasRenderedContent = false;
		while (Date.now() - pollStartMs < 12000) {
			let isPageReady = false;
			try {
				isPageReady = await page.evaluate(() => {
					const bodyElement = document.body;
					const hasBody = !!bodyElement;
					const isBodyMissing = !hasBody;
					if (isBodyMissing) {
						return false;
					}
					const rawBodyText = bodyElement.innerText ?? "";
					const trimmedBodyText = rawBodyText.trim();
					const bodyTextLength = trimmedBodyText.length;
					const hasSubstantialBody = bodyTextLength > 400;

					const rawTitle = document.title ?? "";
					const trimmedTitle = rawTitle.trim();
					const lowercaseTitle = trimmedTitle.toLowerCase();
					const isLoadingTitle = lowercaseTitle.startsWith("loading ");
					const isTitleReady = !isLoadingTitle;

					const scriptElements = document.querySelectorAll("script[src]");
					const scriptArray = Array.from(scriptElements);
					let hasKasadaScript = false;
					for (const scriptElement of scriptArray) {
						const rawSource = scriptElement.getAttribute("src");
						const scriptSource = rawSource ?? "";
						const isIpsScript = scriptSource.includes("ips.js");
						const isKpsdkScript = scriptSource.includes("149e9513-01fa");
						const isKasadaMarker = isIpsScript || isKpsdkScript;
						if (isKasadaMarker) {
							hasKasadaScript = true;
							break;
						}
					}

					const isMissingMainContent = !hasSubstantialBody;
					const hasBlockedKasadaScript =
						hasKasadaScript && isMissingMainContent;
					const hasNoBlockedKasadaScript = !hasBlockedKasadaScript;
					const isContentReady = hasSubstantialBody && isTitleReady;
					const isRendered = isContentReady && hasNoBlockedKasadaScript;
					return isRendered;
				});
			} catch (evaluationError: unknown) {
				const evaluationErrorMessage = String(evaluationError);
				logger.debug("[kasada:poll:eval] page readiness check threw", {
					error: evaluationErrorMessage,
				});
			}

			if (isPageReady) {
				hasRenderedContent = true;
				break;
			}
			await page.waitForTimeout(1000);
		}

		if (hasRenderedContent) {
			await page.waitForTimeout(1000);
		}
	};

	const solve = async (
		url: string,
		options?: TScrapeOptions,
	): Promise<TSolverOutcome> => {
		logger.info("[kasada:solve] initiating kasada handshake mitigation", {
			url: url,
		});
		const parsedUrl = new URL(url);
		const hostname = parsedUrl.hostname;
		const userAgent = resolveUserAgent(options);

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
					"[kasada:pure-http:cache] probing target with cached cookies",
					{ url: url },
				);
				const cachedResponse = await transport.fetch(url, cachedFetchOptions);
				const isCachedBlocked = detects(
					cachedResponse.status,
					cachedResponse.body,
					cachedResponse.headers,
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
				logger.warn("[kasada:pure-http:cache-failed] falling back to probe", {
					error: cacheErrorMessage,
				});
			}
		}

		const isInitialProbeSkipped = options?.skipInitialProbe === true;
		const isInitialProbeAllowed = hasTransport && !isInitialProbeSkipped;
		if (isInitialProbeAllowed) {
			try {
				logger.info("[kasada:pure-http] probing target via protocol harvest", {
					url: url,
				});
				const initialResponse = await transport.fetch(url, options);
				const isBlocked = detects(
					initialResponse.status,
					initialResponse.body,
					initialResponse.headers,
				);
				const isInitialStatusOk = initialResponse.status === 200;
				const isInitialDirectClear = !isBlocked && isInitialStatusOk;
				if (isInitialDirectClear) {
					const cookieEntries = Object.entries(initialResponse.cookies);
					const harvestedCookies: TCookieItem[] = cookieEntries.map(
						([name, value]) => ({
							name: name,
							value: value,
							domain: hostname,
						}),
					);
					const hasHarvestedCookies = harvestedCookies.length > 0;
					if (hasHarvestedCookies) {
						await dependencies.cache.set(hostname, harvestedCookies, 3600);
					}
					return {
						unblockedHtml: initialResponse.body,
						cookies: harvestedCookies,
						cleared: true,
					};
				}

				const seed = extractKasadaHarvestSeed(
					initialResponse.body,
					initialResponse.cookies,
				);
				const kasadaHeaders = synthesizeKasadaHeaders(seed, userAgent);

				const retryOptions: TScrapeOptions = {
					...options,
					headers: {
						...options?.headers,
						...kasadaHeaders,
					},
				};

				const retryResponse = await transport.fetch(url, retryOptions);
				const isRetryBlocked = detects(
					retryResponse.status,
					retryResponse.body,
					retryResponse.headers,
				);
				const isRetryStatusOk = retryResponse.status === 200;
				const isRetryClear = !isRetryBlocked && isRetryStatusOk;
				if (isRetryClear) {
					const cookieEntries = Object.entries(retryResponse.cookies);
					const clearedCookies: TCookieItem[] = cookieEntries.map(
						([name, value]) => ({
							name: name,
							value: value,
							domain: hostname,
						}),
					);
					const hasClearedCookies = clearedCookies.length > 0;
					if (hasClearedCookies) {
						await dependencies.cache.set(hostname, clearedCookies, 3600);
					}
					return {
						unblockedHtml: retryResponse.body,
						cookies: clearedCookies,
						cleared: true,
					};
				}
			} catch (pureError: unknown) {
				const errorMessage =
					pureError instanceof Error ? pureError.message : String(pureError);
				logger.warn("[kasada:pure-http:failed] falling back to browser", {
					error: errorMessage,
				});
			}
		}

		logger.info("[kasada:solve] launching camoufox for kasada handshake", {
			url: url,
		});
		const isHeadless = options?.headless ?? true;
		const browserOptions = {
			headless: isHeadless,
			timeoutMs: options?.timeoutMs ?? 45000,
			cookies: options?.cookies,
			interactionHandler: handleKasadaInteraction,
		};
		const page = await dependencies.browser.fetchPage(url, browserOptions);

		const isStillBlocked = detects(page.status, page.html);
		const isCleared = !isStillBlocked;
		const hasCookies = page.cookies.length > 0;
		const hasCacheableCookies = hasCookies && isCleared;
		if (hasCacheableCookies) {
			const cookiesToCache = [...page.cookies];
			const pageUserAgent = page.userAgent;
			const hasPageUserAgent = !!pageUserAgent;
			if (hasPageUserAgent) {
				cookiesToCache.push({
					name: CACHED_USER_AGENT_KEY,
					value: pageUserAgent,
				});
			}
			await dependencies.cache.set(hostname, cookiesToCache, 3600);
		}

		return {
			unblockedHtml: page.html,
			cookies: page.cookies,
			cleared: isCleared,
			userAgent: page.userAgent,
			acceptLanguage: page.acceptLanguage,
		};
	};

	return {
		vendor: vendor,
		detects: detects,
		solve: solve,
	};
};
