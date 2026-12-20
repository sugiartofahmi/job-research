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
import {
	calculateAlibabaAcwCookie,
	extractAlibabaHarvestSeed,
} from "./harvest.ts";

export type TAlibabaSolverDeps = {
	browser: IBrowserClient;
	transport?: ITransportClient;
	cache: ICache;
	logger: ILogger;
};

export const createAlibabaSolver = (
	dependencies: TAlibabaSolverDeps,
): IChallengeSolver => {
	const vendor = "alibaba";
	const logger = dependencies.logger;

	const detects = (statusCode: number, html: string): boolean => {
		const lowercaseHtml = html.toLowerCase();
		const hasAlibabaWaf =
			lowercaseHtml.includes("aliyun_waf") ||
			lowercaseHtml.includes("nocaptcha");
		const hasNoCaptchaScript =
			lowercaseHtml.includes("nc.js") || lowercaseHtml.includes("umidtoken");
		const hasMarker = hasAlibabaWaf || hasNoCaptchaScript;
		const isBlockedCode =
			statusCode === 403 || statusCode === 429 || statusCode === 200;
		const isBlocked = isBlockedCode && hasMarker;
		return isBlocked;
	};

	const solve = async (
		url: string,
		options?: TScrapeOptions,
	): Promise<TSolverOutcome> => {
		logger.info(
			"[alibaba:forensics] analyzing alibaba aliyun waf nocaptcha parameters",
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
					"[alibaba:pure-http:cache] probing target with cached cookies",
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
				logger.warn("[alibaba:pure-http:cache-failed] falling back to probe", {
					error: cacheErrorMessage,
				});
			}
		}

		if (hasTransport) {
			try {
				logger.info("[alibaba:pure-http] probing target via protocol harvest", {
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

				const seed = extractAlibabaHarvestSeed(
					initialResponse.body,
					initialResponse.cookies,
				);
				const acwCookie = calculateAlibabaAcwCookie(seed.seedHex);
				const calculatedCookies: Record<string, string> = {
					...initialResponse.cookies,
					[acwCookie.name]: acwCookie.value,
				};

				const retryOptions: TScrapeOptions = {
					...options,
					cookies: calculatedCookies,
				};

				const retryResponse = await transport.fetch(url, retryOptions);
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
				logger.warn("[alibaba:pure-http:failed] falling back to browser", {
					error: errorMessage,
				});
			}
		}

		const interactionHandler = async (rawPage: unknown): Promise<void> => {
			const page = asInteractablePage(rawPage);
			const hasPage = !!page;
			if (!hasPage) {
				return;
			}
			let sliderButtonElement: TInteractableElement | null = null;
			try {
				sliderButtonElement = await page.$(".nc_iconfont.btn_slide");
			} catch (findError) {
				const findErrorMessage = String(findError);
				logger.debug("[alibaba:slider:find] slider element query threw", {
					error: findErrorMessage,
				});
			}
			const sliderButton = sliderButtonElement;
			const hasSliderButton = !!sliderButton;
			if (hasSliderButton) {
				let boundingBox = null;
				try {
					boundingBox = await sliderButton.boundingBox();
				} catch (boundingBoxError) {
					const boundingBoxErrorMessage = String(boundingBoxError);
					logger.debug("[alibaba:slider:box] bounding box query threw", {
						error: boundingBoxErrorMessage,
					});
				}
				const box = boundingBox;
				const hasBoundingBox = !!box;
				if (hasBoundingBox) {
					const halfWidth = box.width / 2;
					const startX = box.x + halfWidth;
					const halfHeight = box.height / 2;
					const startY = box.y + halfHeight;
					const targetX = startX + 300;

					await page.mouse.move(startX, startY);
					await page.mouse.down();
					await page.waitForTimeout(100);

					const intermediateX1 = startX + 100;
					const intermediateY1 = startY + 2;
					await page.mouse.move(intermediateX1, intermediateY1);
					await page.waitForTimeout(80);

					const intermediateX2 = startX + 220;
					const intermediateY2 = startY - 1;
					await page.mouse.move(intermediateX2, intermediateY2);
					await page.waitForTimeout(90);

					await page.mouse.move(targetX, startY);
					await page.mouse.up();
					await page.waitForTimeout(2000);
				}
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
