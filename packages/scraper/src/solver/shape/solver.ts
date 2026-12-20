import {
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
import {
	extractShapeHarvestSeed,
	synthesizeShapeTelemetry,
} from "./harvest.ts";

export type TShapeSolverDeps = {
	browser: IBrowserClient;
	transport?: ITransportClient;
	cache: ICache;
	logger: ILogger;
};

export const createShapeSolver = (
	dependencies: TShapeSolverDeps,
): IChallengeSolver => {
	const vendor = "shape";
	const logger = dependencies.logger;

	const detects = (statusCode: number, html: string): boolean => {
		const lowercaseHtml = html.toLowerCase();
		const hasShapeScript =
			lowercaseHtml.includes("wt2/") || lowercaseHtml.includes("window._shape");
		const hasShapeCookie =
			lowercaseHtml.includes("ts01") || lowercaseHtml.includes("shape_token");
		const hasF5 =
			lowercaseHtml.includes("f5_cspm") ||
			lowercaseHtml.includes("shape security");
		const hasMarker = hasShapeScript || hasShapeCookie || hasF5;
		const isBlockedCode = statusCode === 403 || statusCode === 429;
		const isBlocked = isBlockedCode && hasMarker;
		return isBlocked;
	};

	const solve = async (
		url: string,
		options?: TScrapeOptions,
	): Promise<TSolverOutcome> => {
		logger.info("[shape:solve] initiating f5 shape security mitigation", {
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
					"[shape:pure-http:cache] probing target with cached cookies",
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
				logger.warn("[shape:pure-http:cache-failed] falling back to probe", {
					error: cacheErrorMessage,
				});
			}
		}

		if (hasTransport) {
			try {
				logger.info("[shape:pure-http] probing target via protocol harvest", {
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

				const seed = extractShapeHarvestSeed(
					initialResponse.body,
					initialResponse.cookies,
				);
				const telemetry = synthesizeShapeTelemetry(seed, userAgent);
				void telemetry;

				const telemetryUrl = seed.telemetryUrl;
				const hasTelemetryUrl = !!telemetryUrl;
				if (hasTelemetryUrl) {
					const shapeOptions: TScrapeOptions = {
						headers: {
							"Content-Type": "application/json",
							"User-Agent": userAgent,
						},
					};
					await transport.fetch(telemetryUrl, shapeOptions);
				}

				const retryResponse = await transport.fetch(url, options);
				const isRetryBlocked = detects(
					retryResponse.status,
					retryResponse.body,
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
				logger.warn("[shape:pure-http:failed] falling back to browser", {
					error: errorMessage,
				});
			}
		}

		logger.info("[shape:solve] launching camoufox for f5 shape security", {
			url: url,
		});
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
