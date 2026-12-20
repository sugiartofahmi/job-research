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

export type TAwsWafSolverDeps = {
	browser: IBrowserClient;
	transport?: ITransportClient;
	cache: ICache;
	logger: ILogger;
};

export const createAwsWafSolver = (
	dependencies: TAwsWafSolverDeps,
): IChallengeSolver => {
	const vendor = "awswaf";
	const logger = dependencies.logger;

	const detects = (statusCode: number, html: string): boolean => {
		const lowercaseHtml = html.toLowerCase();
		const hasAmazonCaptcha = lowercaseHtml.includes("amzn-captcha");
		const hasWafToken =
			lowercaseHtml.includes("aws-waf-token") ||
			lowercaseHtml.includes("awswaf");
		const hasMarker = hasAmazonCaptcha || hasWafToken;
		const isBlockedCode = statusCode === 403 || statusCode === 405;
		const isBlocked = isBlockedCode && hasMarker;
		return isBlocked;
	};

	const handleAwsWafInteraction = async (rawPage: unknown): Promise<void> => {
		const page = asInteractablePage(rawPage);
		const isPageMissing = !page;
		if (isPageMissing) {
			return;
		}

		try {
			const verifyLocator = page.locator(
				'#amzn-captcha-verify-button, button[id*="amzn-captcha"]',
			);
			const firstVerifyLocator = verifyLocator.first();
			const verifyCount = await firstVerifyLocator.count();
			const hasVerifyButton = verifyCount > 0;
			if (hasVerifyButton) {
				const isVerifyVisible = await firstVerifyLocator.isVisible();
				if (isVerifyVisible) {
					await firstVerifyLocator.click();
				}
			}
		} catch (verifyError: unknown) {
			const verifyErrorMessage = String(verifyError);
			logger.debug("[awswaf:verify:click] verify button interaction threw", {
				error: verifyErrorMessage,
			});
		}

		const pollStart = Date.now();
		while (Date.now() - pollStart < 6000) {
			await page.waitForTimeout(1000);
			let hasAwsWafToken = false;
			try {
				const browserContext = page.context();
				const browserCookies = await browserContext.cookies();
				hasAwsWafToken = browserCookies.some(
					(cookie) => cookie.name === "aws-waf-token",
				);
			} catch (cookieError: unknown) {
				const cookieErrorMessage = String(cookieError);
				logger.debug("[awswaf:poll:cookies] cookie check threw", {
					error: cookieErrorMessage,
				});
			}
			if (hasAwsWafToken) {
				await page.waitForTimeout(1000);
				break;
			}

			let isVerifyButtonStillVisible = false;
			try {
				const challengeLocator = page.locator(
					'#amzn-captcha-verify-button, button[id*="amzn-captcha"], #captcha-container, awswaf-captcha',
				);
				const firstChallengeLocator = challengeLocator.first();
				const challengeCount = await firstChallengeLocator.count();
				const hasChallengeElement = challengeCount > 0;
				if (hasChallengeElement) {
					isVerifyButtonStillVisible = await firstChallengeLocator.isVisible();
				}
			} catch (presenceError: unknown) {
				const presenceErrorMessage = String(presenceError);
				logger.debug("[awswaf:poll:dom] challenge visibility check threw", {
					error: presenceErrorMessage,
				});
			}

			let isChallengeHtmlPresent = false;
			try {
				const currentHtml = await page.content();
				const lowercaseCurrentHtml = currentHtml.toLowerCase();
				const hasAmznCaptchaHtml =
					lowercaseCurrentHtml.includes("amzn-captcha");
				const hasAwsWafHtml =
					lowercaseCurrentHtml.includes("aws-waf-token") ||
					lowercaseCurrentHtml.includes("awswaf");
				isChallengeHtmlPresent = hasAmznCaptchaHtml || hasAwsWafHtml;
			} catch (contentError: unknown) {
				const contentErrorMessage = String(contentError);
				logger.debug("[awswaf:poll:content] page content check threw", {
					error: contentErrorMessage,
				});
			}

			const isChallengeActive =
				isVerifyButtonStillVisible || isChallengeHtmlPresent;
			if (!isChallengeActive) {
				break;
			}
		}
	};

	const solve = async (
		url: string,
		options?: TScrapeOptions,
	): Promise<TSolverOutcome> => {
		logger.info("[awswaf:solve] initiating aws waf token mitigation", {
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
					"[awswaf:pure-http:cache] probing target with cached cookies",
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
				logger.warn("[awswaf:pure-http:cache-failed] falling back to probe", {
					error: cacheErrorMessage,
				});
			}
		}

		const isInitialProbeSkipped = options?.skipInitialProbe === true;
		const isInitialProbeAllowed = hasTransport && !isInitialProbeSkipped;
		if (isInitialProbeAllowed) {
			try {
				logger.info("[awswaf:pure-http] probing target via protocol harvest", {
					url: url,
				});
				const initialResponse = await transport.fetch(url, options);
				const isBlocked = detects(initialResponse.status, initialResponse.body);
				const isInitialStatusOk = initialResponse.status === 200;
				const isNotBlockedInitial = !isBlocked;
				const isInitialDirectClear = isNotBlockedInitial && isInitialStatusOk;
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
				logger.warn("[awswaf:pure-http:failed] falling back to browser", {
					error: errorMessage,
				});
			}
		}

		logger.info("[awswaf:solve] launching camoufox for aws waf challenge", {
			url: url,
		});
		const isHeadless = options?.headless ?? true;
		const browserOptions = {
			headless: isHeadless,
			timeoutMs: options?.timeoutMs ?? 45000,
			cookies: options?.cookies,
			interactionHandler: handleAwsWafInteraction,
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
		};
	};

	return {
		vendor: vendor,
		detects: detects,
		solve: solve,
	};
};
