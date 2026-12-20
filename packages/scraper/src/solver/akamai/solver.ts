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
import { detectAkamaiActive, detectAkamaiBlocked } from "./detect.ts";
import {
	extractAkamaiHarvestSeed,
	synthesizeAkamaiSensorPacket,
} from "./harvest.ts";

export type TAkamaiSolverDeps = {
	browser: IBrowserClient;
	transport?: ITransportClient;
	cache: ICache;
	logger: ILogger;
};

export const createAkamaiSolver = (
	dependencies: TAkamaiSolverDeps,
): IChallengeSolver => {
	const vendor = "akamai";
	const logger = dependencies.logger;

	const detects = createVendorDetects(detectAkamaiBlocked, detectAkamaiActive);

	const solve = async (
		url: string,
		options?: TScrapeOptions,
	): Promise<TSolverOutcome> => {
		logger.info("[akamai:solve] initiating akamai challenge mitigation", {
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
					"[akamai:pure-http:cache] probing target with cached cookies",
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
				logger.warn("[akamai:pure-http:cache-failed] falling back to probe", {
					error: cacheErrorMessage,
				});
			}
		}

		const isInitialProbeSkipped = options?.skipInitialProbe === true;
		const isInitialProbeAllowed = hasTransport && !isInitialProbeSkipped;
		if (isInitialProbeAllowed) {
			try {
				logger.info("[akamai:pure-http] probing target via protocol harvest", {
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
					const validEntries = cookieEntries.filter(([name, value]) => {
						const isBadAbck = name === "_abck" && value.includes("~-1~");
						const isBadMi = name === "bm_mi";
						const isValid = !isBadAbck && !isBadMi;
						return isValid;
					});
					const harvestedCookies: TCookieItem[] = validEntries.map(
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

				const seed = extractAkamaiHarvestSeed(
					initialResponse.cookies,
					hostname,
				);
				const sensorData = synthesizeAkamaiSensorPacket(seed);
				void sensorData;
				const sensorHeaders = {
					"Content-Type": "text/plain;charset=UTF-8",
					"User-Agent": userAgent,
					Origin: `https://${hostname}`,
					Referer: url,
				};
				const sensorPostOptions: TScrapeOptions = {
					headers: sensorHeaders,
					cookies: initialResponse.cookies,
				};

				await transport.fetch(seed.sensorEndpoint, sensorPostOptions);

				const retryResponse = await transport.fetch(url, options);
				const isRetryBlocked = detects(
					retryResponse.status,
					retryResponse.body,
					retryResponse.headers,
				);
				const isRetryStatusOk = retryResponse.status === 200;
				const isRetryClear = !isRetryBlocked && isRetryStatusOk;
				if (isRetryClear) {
					const cookieEntries = Object.entries(retryResponse.cookies);
					const validEntries = cookieEntries.filter(([name, value]) => {
						const isBadAbck = name === "_abck" && value.includes("~-1~");
						const isBadMi = name === "bm_mi";
						const isValid = !isBadAbck && !isBadMi;
						return isValid;
					});
					const clearedCookies: TCookieItem[] = validEntries.map(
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
				logger.warn("[akamai:pure-http:failed] falling back to browser", {
					error: errorMessage,
				});
			}
		}

		logger.info("[akamai:solve] launching camoufox for akamai bot manager", {
			url: url,
		});
		const isHeadless = options?.headless ?? true;
		const browserOptions = {
			headless: isHeadless,
			timeoutMs: options?.timeoutMs ?? 45000,
			cookies: options?.cookies,
			interactionHandler: async (rawPage: unknown) => {
				const page = asInteractablePage(rawPage);
				const hasPage = !!page;
				if (!hasPage) {
					return;
				}
				for (let pollIndex = 0; pollIndex < 15; pollIndex++) {
					await page.waitForTimeout(1000);
					let hasRefresh = false;
					try {
						hasRefresh = await page.evaluate(() => {
							const meta = document.querySelector(
								'meta[http-equiv="refresh" i]',
							);
							return !!meta;
						});
					} catch (evaluationError: unknown) {
						const errorMessage =
							evaluationError instanceof Error
								? evaluationError.message
								: String(evaluationError);
						logger.debug("[akamai:refresh:eval:failed]", {
							error: errorMessage,
						});
						hasRefresh = false;
					}
					if (!hasRefresh) {
						break;
					}
				}
				try {
					const mouse = page.mouse;
					const hasMouse = !!mouse;
					if (hasMouse) {
						const hasMoveMethod = typeof mouse.move === "function";
						if (hasMoveMethod) {
							const moveOptions = { steps: 12 };
							for (let moveIndex = 0; moveIndex < 3; moveIndex++) {
								const randomRatioX = Math.random();
								const offsetX = Math.floor(randomRatioX * 541);
								const targetX = 220 + offsetX;
								const randomRatioY = Math.random();
								const offsetY = Math.floor(randomRatioY * 341);
								const targetY = 180 + offsetY;
								await mouse.move(targetX, targetY, moveOptions);
								await page.waitForTimeout(350);
							}
						}
					}
					const hasEvaluate = typeof page.evaluate === "function";
					if (hasEvaluate) {
						await page.evaluate(() => {
							window.scrollBy(0, 120);
						});
					}
				} catch (entropyError: unknown) {
					const errorMessage =
						entropyError instanceof Error
							? entropyError.message
							: String(entropyError);
					logger.debug("[akamai:entropy:failed]", { error: errorMessage });
				}
				await page.waitForTimeout(2000);
			},
		};
		const page = await dependencies.browser.fetchPage(url, browserOptions);

		const isStillBlocked = detects(page.status, page.html);
		const isCleared = !isStillBlocked;
		const validCookies = page.cookies.filter((cookie) => {
			const isBadAbck =
				cookie.name === "_abck" && cookie.value.includes("~-1~");
			const isBadMi = cookie.name === "bm_mi";
			const isKeep = !isBadAbck && !isBadMi;
			return isKeep;
		});
		const hasCookies = validCookies.length > 0;
		const hasCacheableCookies = hasCookies && isCleared;
		if (hasCacheableCookies) {
			const cookiesToCache = [...validCookies];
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
		};
	};

	return {
		vendor: vendor,
		detects: detects,
		solve: solve,
	};
};
