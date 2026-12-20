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

export type TTurnstileSolverDeps = {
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
	} catch (error) {
		logger.warn("[turnstile:normalize] url parse failed", {
			url: rawUrl,
			error: String(error),
		});
		return rawUrl;
	}
};

export const createTurnstileSolver = (
	dependencies: TTurnstileSolverDeps,
): IChallengeSolver => {
	const vendor = "turnstile";
	const logger = dependencies.logger;

	const detects = (statusCode: number, html: string): boolean => {
		const isBlockedStatus = statusCode === 403 || statusCode === 503;
		const hasActiveChallengeForm =
			html.includes('id="challenge-form"') ||
			html.includes('id="challenge-stage"') ||
			html.includes('class="cf-browser-verification"') ||
			html.includes('data-translate="blocked_why_headline"') ||
			html.includes('data-translate="challenge_headline"');

		if (isBlockedStatus) {
			const hasTurnstileTag =
				html.includes("cf-turnstile") ||
				html.includes('name="cf-turnstile-response"');
			const hasTurnstileWidget = html.includes("cf-chl-widget");
			const hasTurnstileScript = html.includes(
				"challenges.cloudflare.com/turnstile",
			);
			const isTurnstileBlocked =
				hasActiveChallengeForm ||
				hasTurnstileTag ||
				hasTurnstileWidget ||
				hasTurnstileScript;
			return isTurnstileBlocked;
		}
		return hasActiveChallengeForm;
	};

	const handleTurnstileInteraction = async (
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
				"[id*='cf-chl-widget'], input[name*='turnstile'], .main-content div",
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
		}

		const waitStart = Date.now();
		while (Date.now() - waitStart < 35000) {
			await page.waitForTimeout(1000);
			const context = page.context();
			const cookies = await context.cookies();
			const hasClearance = cookies.some(
				(cookie) => cookie.name === "cf_clearance",
			);
			if (hasClearance) {
				const reloadWait = {
					timeout: 10000,
					waitUntil: "domcontentloaded" as const,
				};
				try {
					await page.waitForNavigation(reloadWait);
				} catch (navigationError) {
					logger.debug("[turnstile:nav:wait] navigation wait error", {
						error: String(navigationError),
					});
				}
				await page.waitForTimeout(3000);
				break;
			}

			let isStillChallenge = false;
			try {
				isStillChallenge = await page.evaluate(() => {
					const windowObject = window as unknown as Record<string, unknown>;
					const challengeOption = windowObject._cf_chl_opt;
					const hasChallengeOption = !!challengeOption;
					const widget = document.querySelector(
						"[id^='cf-chl-widget'], script[src*='challenge-platform'], #challenge-error-text, #challenge-form",
					);
					const hasWidget = !!widget;
					const isPending = hasChallengeOption || hasWidget;
					return isPending;
				});
			} catch (evaluationError) {
				logger.debug("[turnstile:poll:eval] challenge status check threw", {
					error: String(evaluationError),
				});
				isStillChallenge = false;
			}

			if (!isStillChallenge) {
				break;
			}
		}

		const postCookies = await page.context().cookies();
		const hasPostClearance = postCookies.some(
			(cookie) => cookie.name === "cf_clearance",
		);
		const currentUrl = page.url();
		let isStillInChallengeDom = false;
		try {
			isStillInChallengeDom = await page.evaluate(() => {
				const windowObject = window as unknown as Record<string, unknown>;
				const challengeOption = windowObject._cf_chl_opt;
				const hasChallengeOption = !!challengeOption;
				const widget = document.querySelector(
					"[id^='cf-chl-widget'], script[src*='challenge-platform'], #challenge-error-text, #challenge-form",
				);
				const hasWidget = !!widget;
				const isPending = hasChallengeOption || hasWidget;
				return isPending;
			});
		} catch (domError) {
			logger.debug("[turnstile:dom:check] challenge dom check threw", {
				error: String(domError),
			});
			isStillInChallengeDom = false;
		}

		const isReloadRequired = hasPostClearance && isStillInChallengeDom;
		if (isReloadRequired) {
			const reloadOptions = {
				waitUntil: "domcontentloaded" as const,
				timeout: 20000,
			};
			try {
				await page.goto(currentUrl, reloadOptions);
			} catch (navigationError) {
				logger.warn("[turnstile:reload:error] page reload threw error", {
					error: String(navigationError),
				});
			}
			await page.waitForTimeout(3000);
		}
	};

	const solve = async (
		url: string,
		options?: TScrapeOptions,
	): Promise<TSolverOutcome> => {
		const targetUrl = normalizeUrl(url, logger);
		logger.info("[turnstile:solve] initiating turnstile mitigation", {
			url: targetUrl,
		});
		const parsedUrl = new URL(targetUrl);
		const hostname = parsedUrl.hostname;

		const transport = dependencies.transport;
		const hasTransport = !!transport;
		if (hasTransport) {
			try {
				const cached = await dependencies.cache.get(hostname);
				const hasCached = !!cached;
				if (hasCached) {
					const hasClearanceCookie = !!cached.cf_clearance;
					if (hasClearanceCookie) {
						const cachedOptions: TScrapeOptions = {
							...options,
							cookies: {
								...options?.cookies,
								...cached,
							},
						};
						const cachedResponse = await transport.fetch(
							targetUrl,
							cachedOptions,
						);
						const isNotBlocked = !detects(
							cachedResponse.status,
							cachedResponse.body,
						);
						const isCacheOk = cachedResponse.status === 200;
						const isCacheCleared = isNotBlocked && isCacheOk;
						if (isCacheCleared) {
							const cookieEntries = Object.entries(cachedResponse.cookies);
							const clearedCookies: TCookieItem[] = cookieEntries.map(
								([name, value]) => ({
									name: name,
									value: value,
									domain: hostname,
								}),
							);
							return {
								unblockedHtml: cachedResponse.body,
								cookies: clearedCookies,
								cleared: true,
							};
						}
					}
				}

				const isInitialProbeSkipped = options?.skipInitialProbe === true;
				const isInitialProbeAllowed = !isInitialProbeSkipped;
				if (isInitialProbeAllowed) {
					logger.info(
						"[turnstile:pure-http] probing target via protocol harvest",
						{
							url: targetUrl,
						},
					);
					const initialResponse = await transport.fetch(targetUrl, options);
					const isBlocked = detects(
						initialResponse.status,
						initialResponse.body,
					);
					const isOkStatus = initialResponse.status === 200;
					const isNotBlockedInitial = !isBlocked;
					const isPureSuccess = isNotBlockedInitial && isOkStatus;
					if (isPureSuccess) {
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
				}
			} catch (pureHttpError: unknown) {
				const errorMessage =
					pureHttpError instanceof Error
						? pureHttpError.message
						: String(pureHttpError);
				logger.warn("[turnstile:pure-http:failed] falling back to browser", {
					error: errorMessage,
				});
			}
		}

		logger.info("[turnstile:solve] launching camoufox for turnstile widget", {
			url: targetUrl,
		});
		const origin = parsedUrl.origin;
		const pathname = parsedUrl.pathname;
		const search = parsedUrl.search;
		const isRoot = pathname === "/" && search.length === 0;
		const preNavigationUrl = isRoot ? undefined : origin;

		const isHeadless = options?.headless ?? true;
		const browserOptions = {
			headless: isHeadless,
			timeoutMs: options?.timeoutMs ?? 60000,
			cookies: options?.cookies,
			preNavigationUrl: preNavigationUrl,
			referer: origin,
			interactionHandler: handleTurnstileInteraction,
		};
		const page = await dependencies.browser.fetchPage(
			targetUrl,
			browserOptions,
		);

		const isStillBlocked = detects(page.status, page.html);
		const isSuccess = !isStillBlocked;

		const hasCookies = page.cookies.length > 0;
		const isCacheable = hasCookies && isSuccess;
		if (isCacheable) {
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
			cleared: isSuccess,
			userAgent: page.userAgent,
		};
	};

	return {
		vendor: vendor,
		detects: detects,
		solve: solve,
	};
};
