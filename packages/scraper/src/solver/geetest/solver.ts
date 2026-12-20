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
import {
	type TInteractableElement,
	asInteractablePage,
} from "../page-types.ts";

export type TGeetestSolverDeps = {
	browser: IBrowserClient;
	transport?: ITransportClient;
	cache: ICache;
	logger: ILogger;
};

export const createGeetestSolver = (
	dependencies: TGeetestSolverDeps,
): IChallengeSolver => {
	const vendor = "geetest";
	const logger = dependencies.logger;

	const detects = (statusCode: number, html: string): boolean => {
		const lowercaseHtml = html.toLowerCase();
		const hasGeetestScript =
			lowercaseHtml.includes("gt.js") || lowercaseHtml.includes("geetest.com");
		const hasGeetestDom =
			html.includes('class="geetest_holder"') ||
			html.includes('id="geetest_holder"') ||
			html.includes("geetest_radar");
		const hasMarker = hasGeetestScript || hasGeetestDom;
		const isBlockedCode = statusCode === 403 || statusCode === 429;
		const isBlocked = (isBlockedCode && hasMarker) || hasGeetestDom;
		return isBlocked;
	};

	const solve = async (
		url: string,
		options?: TScrapeOptions,
	): Promise<TSolverOutcome> => {
		logger.info("[geetest:solve] initiating geetest challenge mitigation", {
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
					"[geetest:pure-http:cache] probing target with cached cookies",
					{
						url: url,
					},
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
				logger.warn("[geetest:pure-http:cache-failed] falling back to probe", {
					error: cacheErrorMessage,
				});
			}
		}

		if (hasTransport) {
			try {
				logger.info("[geetest:pure-http] probing target via protocol harvest", {
					url: url,
				});
				const initialResponse = await transport.fetch(url, options);
				const isBlocked = detects(initialResponse.status, initialResponse.body);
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
				logger.warn("[geetest:pure-http:failed] falling back to browser", {
					error: errorMessage,
				});
			}
		}

		logger.info("[geetest:solve] launching camoufox for geetest challenge", {
			url: url,
		});
		const interactionHandler = async (rawPage: unknown): Promise<void> => {
			const page = asInteractablePage(rawPage);
			const hasPage = !!page;
			if (!hasPage) {
				return;
			}
			let radarButton: TInteractableElement | null = null;
			try {
				radarButton = await page.$(".geetest_radar_tip");
			} catch (radarError) {
				const radarErrorMessage = String(radarError);
				logger.debug("[geetest:radar:find] query selector failed", {
					error: radarErrorMessage,
				});
			}
			const radar = radarButton;
			const hasRadarButton = !!radar;
			if (hasRadarButton) {
				await page.waitForTimeout(1000);
				try {
					await radar.click();
				} catch (clickError) {
					const clickErrorMessage = String(clickError);
					logger.debug("[geetest:radar:click] click threw", {
						error: clickErrorMessage,
					});
				}
				await page.waitForTimeout(3000);
			}
		};

		const isHeadless = options?.headless ?? true;
		const browserOptions = {
			headless: isHeadless,
			timeoutMs: options?.timeoutMs ?? 45000,
			cookies: options?.cookies,
			interactionHandler: interactionHandler,
		};
		const page = await dependencies.browser.fetchPage(url, browserOptions);

		const isStillBlocked = detects(page.status, page.html);
		const isCleared = !isStillBlocked;
		const hasCookies = page.cookies.length > 0;
		const hasCacheableCookies = hasCookies && isCleared;
		if (hasCacheableCookies) {
			await dependencies.cache.set(hostname, page.cookies, 3600);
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
