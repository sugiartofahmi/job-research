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
import { asInteractablePage } from "../page-types.ts";

export type TBdturingSolverDeps = {
	browser: IBrowserClient;
	transport?: ITransportClient;
	cache: ICache;
	logger: ILogger;
};

export const createBdturingSolver = (
	dependencies: TBdturingSolverDeps,
): IChallengeSolver => {
	const vendor = "bdturing";
	const logger = dependencies.logger;

	const detects = (statusCode: number, html: string): boolean => {
		const lowercaseHtml = html.toLowerCase();
		const hasBdturing =
			lowercaseHtml.includes("bdturing") ||
			lowercaseHtml.includes("bytedance") ||
			lowercaseHtml.includes("secsdk");
		const hasVerify =
			lowercaseHtml.includes("verify_ticket") ||
			lowercaseHtml.includes("verifycenter");
		const hasMarker = hasBdturing || hasVerify;
		const isBlockedCode = statusCode === 403 || statusCode === 429;
		const isBlocked = isBlockedCode && hasMarker;
		return isBlocked;
	};

	const handleBdturingInteraction = async (rawPage: unknown): Promise<void> => {
		const page = asInteractablePage(rawPage);
		const isPageMissing = !page;
		if (isPageMissing) {
			return;
		}

		const isVerifyContainerVisible = async (): Promise<boolean> => {
			try {
				const verifyLocator = page.locator(
					'#captcha_verify_container, iframe[src*="verify.snssdk.com"]',
				);
				const firstVerifyLocator = verifyLocator.first();
				const verifyCount = await firstVerifyLocator.count();
				const hasVerifyElement = verifyCount > 0;
				if (!hasVerifyElement) {
					return false;
				}
				const isVisible = await firstVerifyLocator.isVisible();
				return isVisible;
			} catch (visibilityError: unknown) {
				const visibilityErrorMessage = String(visibilityError);
				logger.debug("[bdturing:poll:visibility] container check threw", {
					error: visibilityErrorMessage,
				});
				return false;
			}
		};

		const isInitiallyVisible = await isVerifyContainerVisible();
		if (!isInitiallyVisible) {
			return;
		}

		const pollStart = Date.now();
		while (Date.now() - pollStart < 6000) {
			await page.waitForTimeout(1000);
			const isStillVisible = await isVerifyContainerVisible();
			if (!isStillVisible) {
				break;
			}
		}
	};

	const solve = async (
		url: string,
		options?: TScrapeOptions,
	): Promise<TSolverOutcome> => {
		logger.info(
			"[bdturing:solve] initiating bytedance bdturing challenge mitigation",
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
					"[bdturing:pure-http:cache] probing target with cached cookies",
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
				logger.warn("[bdturing:pure-http:cache-failed] falling back to probe", {
					error: cacheErrorMessage,
				});
			}
		}

		if (hasTransport) {
			try {
				logger.info(
					"[bdturing:pure-http] probing target via protocol harvest",
					{ url: url },
				);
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
				logger.warn("[bdturing:pure-http:failed] falling back to browser", {
					error: errorMessage,
				});
			}
		}

		logger.info("[bdturing:solve] launching camoufox for bdturing", {
			url: url,
		});
		const isHeadless = options?.headless ?? true;
		const browserOptions = {
			headless: isHeadless,
			timeoutMs: options?.timeoutMs ?? 45000,
			cookies: options?.cookies,
			interactionHandler: handleBdturingInteraction,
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
