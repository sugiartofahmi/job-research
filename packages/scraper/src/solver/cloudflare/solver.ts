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
import {
	extractAcceptLanguageHeader,
	resolveAcceptLanguage,
} from "../accept-language.ts";
import { asInteractablePage } from "../page-types.ts";
import { createVendorDetects } from "../vendor-detect.ts";
import { detectCloudflareActive, detectCloudflareBlocked } from "./detect.ts";

export type TCloudflareSolverDeps = {
	browser: IBrowserClient;
	transport?: ITransportClient;
	cache: ICache;
	logger: ILogger;
};

const normalizeUrl = (rawUrl: string, logger: ILogger): string => {
	try {
		const parsed = new URL(rawUrl);
		parsed.searchParams.delete("__cf_chl_tk");
		parsed.searchParams.delete("__cf_chl_f_tk");
		parsed.searchParams.delete("__cf_chl_rt_tk");
		const normalized = parsed.toString();
		return normalized;
	} catch (urlError) {
		logger.warn("[cloudflare:normalize] url parse error", {
			rawUrl: rawUrl,
			error: String(urlError),
		});
		return rawUrl;
	}
};

export const createCloudflareSolver = (
	dependencies: TCloudflareSolverDeps,
): IChallengeSolver => {
	const vendor = "cloudflare";
	const logger = dependencies.logger;

	const detects = createVendorDetects(
		detectCloudflareBlocked,
		detectCloudflareActive,
	);

	const findCachedClearance = async (
		hostname: string,
	): Promise<Record<string, string> | null> => {
		try {
			const cached = await dependencies.cache.get(hostname);
			const hasClearance = !!cached?.cf_clearance;
			if (hasClearance) {
				logger.info(
					"[cloudflare:cache:hit] found cached cf_clearance in session cache",
					{
						hostname: hostname,
					},
				);
				return cached;
			}
			logger.info("[cloudflare:cache:miss] no cached cf_clearance found", {
				hostname: hostname,
			});
			return null;
		} catch (error: unknown) {
			const errorMessage =
				error instanceof Error ? error.message : String(error);
			logger.warn("[cloudflare:cache:error] cache lookup threw error", {
				hostname: hostname,
				error: errorMessage,
			});
			return null;
		}
	};

	const tryFetchWithClearance = async (
		url: string,
		cachedCookies: Record<string, string>,
		options?: TScrapeOptions,
	): Promise<TSolverOutcome | null> => {
		const parsedUrl = new URL(url);
		const hostname = parsedUrl.hostname;

		const cookieMap: Record<string, string> = {};
		const existingCookies = options?.cookies;
		const hasExistingCookies = !!existingCookies;
		if (hasExistingCookies) {
			Object.assign(cookieMap, existingCookies);
		}
		Object.assign(cookieMap, cachedCookies);

		const cachedUserAgent = cachedCookies[CACHED_USER_AGENT_KEY];
		const effectiveUserAgent =
			options?.userAgent || cachedUserAgent || resolveUserAgent(options);
		const customAcceptLanguage = extractAcceptLanguageHeader(options?.headers);
		const effectiveAcceptLanguage = resolveAcceptLanguage(
			customAcceptLanguage,
			"en-US,en;q=0.9",
		);
		const baseHeaders = {
			"User-Agent": effectiveUserAgent,
			Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
			"Accept-Language": effectiveAcceptLanguage,
		};
		const customHeaders = options?.headers;
		const mergedHeaders = Object.assign(baseHeaders, customHeaders);

		const reFetchOptions: TScrapeOptions = {
			...options,
			userAgent: effectiveUserAgent,
			cookies: cookieMap,
			headers: mergedHeaders,
		};

		const transport = dependencies.transport;
		const hasTransport = !!transport;
		if (!hasTransport) {
			return null;
		}
		try {
			logger.info(
				"[cloudflare:pure-http] testing target with cached clearance tokens",
				{
					url: url,
				},
			);
			const directResponse = await transport.fetch(url, reFetchOptions);
			const isStillBlocked = detects(
				directResponse.status,
				directResponse.body,
				directResponse.headers,
			);
			const isOkStatus = directResponse.status === 200;
			const isNotBlocked = !isStillBlocked;
			const isSuccess = isNotBlocked && isOkStatus;

			if (isSuccess) {
				logger.info(
					"[cloudflare:pure-http:cleared] request passed with cached clearance",
					{
						url: url,
						bytes: directResponse.body.length,
					},
				);
				const cookieEntries = Object.entries(cookieMap);
				const cookieItems: TCookieItem[] = [];
				for (const [name, value] of cookieEntries) {
					const isMetaKey = name === CACHED_USER_AGENT_KEY;
					const isPublicCookie = !isMetaKey;
					if (isPublicCookie) {
						cookieItems.push({
							name: name,
							value: value,
							domain: hostname,
							path: "/",
						});
					}
				}
				return {
					unblockedHtml: directResponse.body,
					cookies: cookieItems,
					cleared: true,
					userAgent: effectiveUserAgent,
				};
			}

			logger.warn(
				"[cloudflare:pure-http:expired] cached clearance expired, escalating to browser",
				{
					status: directResponse.status,
				},
			);
			return null;
		} catch (error: unknown) {
			const errorMessage =
				error instanceof Error ? error.message : String(error);
			logger.warn(
				"[cloudflare:pure-http:error] pure http with cached tokens failed",
				{
					error: errorMessage,
				},
			);
			return null;
		}
	};

	const handleCloudflareInteraction = async (
		rawPage: unknown,
	): Promise<void> => {
		const page = asInteractablePage(rawPage);
		const isPageMissing = !page;
		if (isPageMissing) {
			return;
		}
		for (let attempt = 0; attempt < 5; attempt++) {
			await page.waitForTimeout(2000);

			const turnstileIframe = await page.$(
				"iframe[src*='challenges.cloudflare.com']",
			);
			const hasTurnstileIframe = !!turnstileIframe;
			if (hasTurnstileIframe) {
				const frameBox = await turnstileIframe.boundingBox();
				const hasFrameBox = !!frameBox;
				if (hasFrameBox) {
					const halfFrameHeight = frameBox.height / 2;
					const targetX = frameBox.x + 30;
					const targetY = frameBox.y + halfFrameHeight;
					await page.mouse.click(targetX, targetY);
					break;
				}
			}

			const centerWidget = await page.$(
				"[id*='cf-chl-widget'], input[name*='turnstile'], .cf-turnstile",
			);
			const hasCenterWidget = !!centerWidget;
			if (hasCenterWidget) {
				const widgetBox = await centerWidget.boundingBox();
				const hasWidgetBox = !!widgetBox;
				if (hasWidgetBox) {
					const isWide = widgetBox.width > 20;
					const isTall = widgetBox.height > 20;
					const isValidWidgetBox = isWide && isTall;
					if (isValidWidgetBox) {
						const targetX = widgetBox.x + 20;
						const targetY = widgetBox.y + 20;
						await page.mouse.click(targetX, targetY);
						break;
					}
				}
			}

			const perimeterxCaptcha = await page.$("#px-captcha");
			const hasPerimeterxCaptcha = !!perimeterxCaptcha;
			if (hasPerimeterxCaptcha) {
				const captchaBox = await perimeterxCaptcha.boundingBox();
				const hasCaptchaBox = !!captchaBox;
				if (hasCaptchaBox) {
					const isWide = captchaBox.width > 20;
					const isTall = captchaBox.height > 20;
					const isValidCaptchaBox = isWide && isTall;
					if (isValidCaptchaBox) {
						const halfWidth = captchaBox.width / 2;
						const halfHeight = captchaBox.height / 2;
						const centerX = captchaBox.x + halfWidth;
						const centerY = captchaBox.y + halfHeight;
						const moveOptions = {
							steps: 25,
						};
						await page.mouse.move(centerX, centerY, moveOptions);
						await page.waitForTimeout(600);
						await page.mouse.down();
						await page.waitForTimeout(11000);
						await page.mouse.up();
						await page.waitForTimeout(3000);
						break;
					}
				}
			}
		}

		const waitStart = Date.now();
		while (Date.now() - waitStart < 35000) {
			await page.waitForTimeout(1000);
			const context = page.context();
			const cookies = await context.cookies();
			const hasClearance = cookies.some(
				(cookie) => cookie.name === "cf_clearance",
			);
			const hasPerimeterxToken = cookies.some(
				(cookie) => cookie.name === "_px3",
			);
			const hasCloudflareBotCookie = cookies.some(
				(cookie) => cookie.name === "__cf_bm",
			);

			const perimeterxCaptcha = await page.$(
				"#px-captcha, [id*='px-captcha'], #px-block",
			);
			const hasPerimeterxCaptcha = !!perimeterxCaptcha;
			if (hasPerimeterxCaptcha) {
				const captchaBox = await perimeterxCaptcha.boundingBox();
				const hasCaptchaBox = !!captchaBox;
				if (hasCaptchaBox) {
					const isWide = captchaBox.width > 20;
					const isTall = captchaBox.height > 20;
					const isValidCaptchaBox = isWide && isTall;
					if (isValidCaptchaBox) {
						const halfWidth = captchaBox.width / 2;
						const halfHeight = captchaBox.height / 2;
						const centerX = captchaBox.x + halfWidth;
						const centerY = captchaBox.y + halfHeight;
						const moveOptions = {
							steps: 25,
						};
						await page.mouse.move(centerX, centerY, moveOptions);
						await page.waitForTimeout(600);
						await page.mouse.down();
						await page.waitForTimeout(11000);
						await page.mouse.up();
						await page.waitForTimeout(3000);
					}
				}
			}

			let isStillChallenge = false;
			try {
				isStillChallenge = await page.evaluate(() => {
					const challengeForm = document.querySelector(
						"#challenge-form, #challenge-stage, #challenge-running, #challenge-spinner, [data-translate='blocked_why_headline']",
					);
					const isPending = !!challengeForm;
					return isPending;
				});
			} catch (evaluationError) {
				logger.debug(
					"[cloudflare:poll:eval] challenge status evaluation threw",
					{
						error: String(evaluationError),
					},
				);
				isStillChallenge = false;
			}

			const isSecurityPassed =
				hasClearance ||
				hasPerimeterxToken ||
				(hasCloudflareBotCookie && !isStillChallenge) ||
				(!isStillChallenge && cookies.length > 2);

			const isReadyToBreak = isSecurityPassed && !isStillChallenge;
			if (isReadyToBreak) {
				await page.waitForTimeout(1500);
				break;
			}
		}

		const postCookies = await page.context().cookies();
		const hasClearanceCookie = postCookies.some(
			(cookie) => cookie.name === "cf_clearance",
		);
		const currentUrl = page.url();
		let isStillInChallengeDom = false;
		try {
			isStillInChallengeDom = await page.evaluate(() => {
				const challengeForm = document.querySelector(
					"#challenge-form, #challenge-stage, #challenge-running, #challenge-spinner, [data-translate='blocked_why_headline']",
				);
				const isPending = !!challengeForm;
				return isPending;
			});
		} catch (domError) {
			logger.debug("[cloudflare:dom:check] challenge dom check threw", {
				error: String(domError),
			});
			isStillInChallengeDom = false;
		}

		const isReloadRequired = hasClearanceCookie && isStillInChallengeDom;
		if (isReloadRequired) {
			const reloadOptions = {
				waitUntil: "domcontentloaded" as const,
				timeout: 20000,
			};
			try {
				await page.goto(currentUrl, reloadOptions);
			} catch (reloadError) {
				logger.warn("[cloudflare:reload] page reload threw error", {
					error: String(reloadError),
				});
			}
			await page.waitForTimeout(3000);
		}
	};

	const harvestClearanceWithBrowser = async (
		url: string,
		options?: TScrapeOptions,
	): Promise<TSolverOutcome> => {
		logger.info(
			"[cloudflare:browser] launching camoufox for clearance handshake and token capture",
			{
				url: url,
			},
		);
		const parsedUrl = new URL(url);
		const origin = parsedUrl.origin;
		const isHeadless = options?.headless ?? true;
		const browserOptions = {
			headless: isHeadless,
			timeoutMs: options?.timeoutMs ?? 60000,
			cookies: options?.cookies,
			referer: origin,
			interactionHandler: handleCloudflareInteraction,
		};
		const cleanedTargetUrl = new URL(url);
		cleanedTargetUrl.searchParams.delete("__cf_chl_tk");
		cleanedTargetUrl.searchParams.delete("__cf_chl_f_tk");
		cleanedTargetUrl.searchParams.delete("__cf_chl_rt_tk");
		const cleanUrl = cleanedTargetUrl.toString();
		const page = await dependencies.browser.fetchPage(cleanUrl, browserOptions);

		const isStillBlocked = detects(page.status, page.html);
		const isSuccess = !isStillBlocked;

		const hostname = parsedUrl.hostname;
		const hasCookies = page.cookies.length > 0;
		const isCacheable = hasCookies && isSuccess;

		if (isCacheable) {
			const ttlSeconds = 86400 * 30;
			const cookiesToCache = [...page.cookies];
			const pageUserAgent = page.userAgent;
			const hasPageUserAgent = !!pageUserAgent;
			if (hasPageUserAgent) {
				cookiesToCache.push({
					name: CACHED_USER_AGENT_KEY,
					value: pageUserAgent,
				});
			}
			await dependencies.cache.set(hostname, cookiesToCache, ttlSeconds);
			logger.info(
				"[cloudflare:cache:saved] stored clearance tokens in session cache",
				{
					hostname: hostname,
					count: page.cookies.length,
				},
			);
		}

		if (isSuccess) {
			logger.info(
				"[cloudflare:browser:cleared] camoufox cleared cloudflare challenge",
				{
					hostname: hostname,
					cookiesCount: page.cookies.length,
				},
			);
		} else {
			logger.error(
				"[cloudflare:browser:blocked] cloudflare challenge still active after browser handshake",
				undefined,
				{
					status: page.status,
				},
			);
		}

		return {
			unblockedHtml: page.html,
			cookies: page.cookies,
			cleared: isSuccess,
			userAgent: page.userAgent,
			acceptLanguage: page.acceptLanguage,
		};
	};

	const solve = async (
		url: string,
		options?: TScrapeOptions,
	): Promise<TSolverOutcome> => {
		const targetUrl = normalizeUrl(url, logger);
		const parsedUrl = new URL(targetUrl);
		const hostname = parsedUrl.hostname;

		const cachedCookies = await findCachedClearance(hostname);
		const hasCachedCookies = !!cachedCookies;
		if (hasCachedCookies) {
			const pureOutcome = await tryFetchWithClearance(
				targetUrl,
				cachedCookies,
				options,
			);
			const hasPureOutcome = !!pureOutcome;
			if (hasPureOutcome) {
				return pureOutcome;
			}
		}

		const fallbackOutcome = await harvestClearanceWithBrowser(
			targetUrl,
			options,
		);
		return fallbackOutcome;
	};

	return {
		vendor: vendor,
		detects: detects,
		solve: solve,
	};
};
