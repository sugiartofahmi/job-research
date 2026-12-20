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
} from "../../domain/index.ts";
import { asInteractablePage } from "../page-types.ts";
import { createVendorDetects } from "../vendor-detect.ts";
import { detectDatadomeActive, detectDatadomeBlocked } from "./detect.ts";

export type TDatadomeSolverDeps = {
	browser: IBrowserClient;
	transport?: ITransportClient;
	cache: ICache;
	logger: ILogger;
};

export const createDatadomeSolver = (
	dependencies: TDatadomeSolverDeps,
): IChallengeSolver => {
	const vendor = "datadome";
	const logger = dependencies.logger;

	const detects = createVendorDetects(
		detectDatadomeBlocked,
		detectDatadomeActive,
	);

	const handleDatadomeInteraction = async (rawPage: unknown): Promise<void> => {
		const page = asInteractablePage(rawPage);
		const isPageMissing = !page;
		if (isPageMissing) {
			return;
		}

		const checkInterstitialPresent = async (): Promise<boolean> => {
			try {
				const iframeLocator = page.locator(
					'iframe[src*="captcha-delivery.com"]',
				);
				const firstIframeLocator = iframeLocator.first();
				const iframeCount = await firstIframeLocator.count();
				const hasIframe = iframeCount > 0;
				return hasIframe;
			} catch (locatorError: unknown) {
				const locatorErrorMessage = String(locatorError);
				logger.debug("[datadome:interstitial:check] iframe check threw", {
					error: locatorErrorMessage,
				});
				return false;
			}
		};

		const hasInitialInterstitial = await checkInterstitialPresent();
		if (!hasInitialInterstitial) {
			return;
		}

		const pollStart = Date.now();
		const maxPollDurationMs = 15000;
		while (Date.now() - pollStart < maxPollDurationMs) {
			await page.waitForTimeout(1000);
			const isStillInterstitial = await checkInterstitialPresent();

			let hasFullBodyContent = false;
			try {
				hasFullBodyContent = await page.evaluate(() => {
					const bodyElement = document.body;
					const hasBody = !!bodyElement;
					if (!hasBody) {
						return false;
					}
					const bodyText = bodyElement.innerText;
					const trimmedText = bodyText.trim();
					const trimmedLength = trimmedText.length;
					const isSubstantialBody = trimmedLength > 500;
					return isSubstantialBody;
				});
			} catch (evaluationError: unknown) {
				const evaluationErrorMessage = String(evaluationError);
				logger.debug("[datadome:poll:eval] body content check threw", {
					error: evaluationErrorMessage,
				});
			}

			const isIframeGone = !isStillInterstitial;
			const isResolved = isIframeGone || hasFullBodyContent;
			if (isResolved) {
				await page.waitForTimeout(1000);
				break;
			}
		}
	};

	const solve = async (
		url: string,
		options?: TScrapeOptions,
	): Promise<TSolverOutcome> => {
		logger.info("[datadome:solve] initiating datadome challenge mitigation", {
			url: url,
		});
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
					"[datadome:pure-http:cache] probing target with cached cookies",
					{
						url: url,
					},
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
				logger.warn("[datadome:pure-http:cache-failed] falling back to probe", {
					error: cacheErrorMessage,
				});
			}
		}

		const isInitialProbeSkipped = options?.skipInitialProbe === true;
		const isInitialProbeAllowed = hasTransport && !isInitialProbeSkipped;
		if (isInitialProbeAllowed) {
			try {
				logger.info(
					"[datadome:pure-http] probing target via protocol harvest",
					{ url: url },
				);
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
			} catch (pureError: unknown) {
				const errorMessage =
					pureError instanceof Error ? pureError.message : String(pureError);
				logger.warn("[datadome:pure-http:failed] falling back to browser", {
					error: errorMessage,
				});
			}
		}

		logger.info("[datadome:solve] launching camoufox for datadome challenge", {
			url: url,
		});
		const isHeadless = options?.headless ?? true;
		const browserOptions = {
			headless: isHeadless,
			timeoutMs: options?.timeoutMs ?? 45000,
			cookies: options?.cookies,
			interactionHandler: handleDatadomeInteraction,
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
