import {
	CACHED_USER_AGENT_KEY,
	type IBrowserClient,
	type ICache,
	type IChallengeSolver,
	type ILogger,
	type ITransportClient,
	type TScrapeOptions,
	type TSolverOutcome,
} from "../../domain/index.ts";
import {
	type TBoundingBox,
	type TInteractablePage,
	type TInteractableScope,
	asInteractablePage,
} from "../page-types.ts";
import { createVendorDetects } from "../vendor-detect.ts";
import { detectPerimeterxActive, detectPerimeterxBlocked } from "./detect.ts";

export type TPerimeterxSolverDeps = {
	browser: IBrowserClient;
	transport?: ITransportClient;
	cache: ICache;
	logger: ILogger;
};

export type TSolvePerimeterxOnPageOptions = {
	logger?: ILogger;
	maxHoldMs?: number;
	maxWaitAfterReleaseMs?: number;
};

const PX_INNER_BUTTON_SELECTORS = [
	"#px-captcha [role='button']",
	"#px-captcha button",
	".px-captcha-error-button",
	"[aria-label*='Press']",
	"[aria-label*='Hold']",
	"[aria-label*='Tahan']",
	"[role='button']:has-text('Press & Hold')",
	"[role='button']:has-text('Tekan dan tahan')",
	"#px-captcha",
	"[id*='px-captcha']",
	"#px-block",
];

const isPxElementPresentOnPage = async (
	page: TInteractablePage,
): Promise<boolean> => {
	const hasFramesMethod = typeof page.frames === "function";
	const scopes: TInteractableScope[] =
		hasFramesMethod && page.frames ? page.frames() : [page];
	for (const scope of scopes) {
		const isDetached =
			typeof scope.isDetached === "function" ? scope.isDetached() : false;
		if (isDetached) {
			continue;
		}
		try {
			const perimeterxLocator = scope
				.locator("#px-captcha, [id*='px-captcha'], #px-block")
				.first();
			const count = await perimeterxLocator.count();
			const hasPerimeterxLocator = count > 0;
			if (hasPerimeterxLocator) {
				const isLocatorVisible = await perimeterxLocator.isVisible();
				if (isLocatorVisible) {
					return true;
				}
			}
		} catch (checkError: unknown) {
			const ignored = checkError;
			void ignored;
		}
	}
	return false;
};

const findBestPxButtonBox = async (
	page: TInteractablePage,
): Promise<TBoundingBox | null> => {
	const hasFramesMethod = typeof page.frames === "function";
	const scopes: TInteractableScope[] =
		hasFramesMethod && page.frames ? page.frames() : [page];
	let fallbackBox: TBoundingBox | null = null;

	for (const selector of PX_INNER_BUTTON_SELECTORS) {
		for (const scope of scopes) {
			const isDetached =
				typeof scope.isDetached === "function" ? scope.isDetached() : false;
			if (isDetached) {
				continue;
			}
			try {
				const locator = scope.locator(selector).first();
				const count = await locator.count();
				const isMissing = count === 0;
				if (isMissing) {
					continue;
				}
				const isVisible = await locator.isVisible();
				if (!isVisible) {
					continue;
				}
				const box = await locator.boundingBox();
				const isBoxMissing = !box;
				if (isBoxMissing) {
					continue;
				}
				const isTooNarrow = box.width < 40;
				const isTooShort = box.height < 24;
				const isTooSmall = isTooNarrow || isTooShort;
				if (isTooSmall) {
					continue;
				}
				const isCompactButton = box.width <= 460 && box.height <= 140;
				if (isCompactButton) {
					return box;
				}
				const isFallbackMissing = !fallbackBox;
				if (isFallbackMissing) {
					fallbackBox = box;
				}
			} catch (boxError: unknown) {
				const ignored = boxError;
				void ignored;
			}
		}
	}
	return fallbackBox;
};

export const solvePerimeterxOnPage = async (
	rawPage: unknown,
	options?: TSolvePerimeterxOnPageOptions,
): Promise<boolean> => {
	const page = asInteractablePage(rawPage);
	const isPageMissing = !page;
	if (isPageMissing) {
		return false;
	}
	const logger = options?.logger;
	const maxHoldMs = options?.maxHoldMs ?? 12500;
	const maxWaitAfterReleaseMs = options?.maxWaitAfterReleaseMs ?? 15000;

	let rawBox = await findBestPxButtonBox(page);
	const isBoxMissing = !rawBox;
	if (isBoxMissing) {
		await page.waitForTimeout(2000);
		rawBox = await findBestPxButtonBox(page);
	}

	const box = rawBox;
	const hasBox = !!box;
	if (hasBox) {
		const jitterX = (Math.random() - 0.5) * 8;
		const jitterY = (Math.random() - 0.5) * 6;
		const centerX = box.x + box.width / 2 + jitterX;
		const centerY = box.y + box.height / 2 + jitterY;
		const moveOptions = { steps: 22 };
		await page.mouse.move(centerX, centerY, moveOptions);
		const randomDelay = Math.random();
		const scaledDelay = randomDelay * 250;
		const prePressDelay = Math.floor(scaledDelay) + 350;
		await page.waitForTimeout(prePressDelay);
		await page.mouse.down();

		const holdStart = Date.now();
		let stepCount = 0;
		while (Date.now() - holdStart < maxHoldMs) {
			await page.waitForTimeout(450);
			stepCount += 1;
			const elapsed = Date.now() - holdStart;
			const isEarlyCheckReady = elapsed >= 5500;
			if (isEarlyCheckReady) {
				const isStillPresent = await isPxElementPresentOnPage(page);
				if (!isStillPresent) {
					break;
				}
			}
			const isMicroShiftStep = stepCount % 4 === 0;
			if (isMicroShiftStep) {
				const deltaX = (Math.random() - 0.5) * 2;
				const deltaY = (Math.random() - 0.5) * 2;
				await page.mouse.move(centerX + deltaX, centerY + deltaY, { steps: 3 });
			}
		}

		await page.mouse.up();
		await page.waitForTimeout(2000);
	}

	const waitStart = Date.now();
	while (Date.now() - waitStart < maxWaitAfterReleaseMs) {
		const isStillBlocked = await isPxElementPresentOnPage(page);
		if (!isStillBlocked) {
			const reloadWait = {
				timeout: 6000,
				waitUntil: "domcontentloaded" as const,
			};
			try {
				await page.waitForNavigation(reloadWait);
			} catch (navigationError) {
				const hasLogger = !!logger;
				if (hasLogger) {
					logger.debug("[perimeterx:reload:wait] navigation wait timed out", {
						error: String(navigationError),
					});
				}
			}
			await page.waitForTimeout(1500);
			return true;
		}
		await page.waitForTimeout(800);
	}

	const finalStillBlocked = await isPxElementPresentOnPage(page);
	const cleared = !finalStillBlocked;
	return cleared;
};

export const createPerimeterxSolver = (
	dependencies: TPerimeterxSolverDeps,
): IChallengeSolver => {
	const vendor = "perimeterx";
	const logger = dependencies.logger;

	const detects = createVendorDetects(
		detectPerimeterxBlocked,
		detectPerimeterxActive,
	);

	const handlePxCaptchaInteraction = async (page: unknown): Promise<void> => {
		const interactionOptions: TSolvePerimeterxOnPageOptions = {
			logger: logger,
			maxHoldMs: 12500,
			maxWaitAfterReleaseMs: 25000,
		};
		await solvePerimeterxOnPage(page, interactionOptions);
	};

	const harvestTokensWithBrowser = async (
		url: string,
		options?: TScrapeOptions,
	): Promise<TSolverOutcome> => {
		logger.info(
			"[perimeterx:browser] launching camoufox harvester fallback for biometric handshake",
			{
				url: url,
			},
		);
		const isHeadless = options?.headless ?? true;
		const browserOptions = {
			headless: isHeadless,
			timeoutMs: options?.timeoutMs ?? 60000,
			cookies: options?.cookies,
			interactionHandler: handlePxCaptchaInteraction,
		};
		const page = await dependencies.browser.fetchPage(url, browserOptions);

		const isStillBlocked = detects(page.status, page.html);
		const isSuccess = !isStillBlocked;

		const parsedUrl = new URL(url);
		const hostname = parsedUrl.hostname;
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
			await dependencies.cache.set(hostname, cookiesToCache);
		}

		if (isSuccess) {
			logger.info(
				"[perimeterx:browser:success] camoufox harvester unblocked target",
				{
					hostname: hostname,
					cookiesCount: page.cookies.length,
				},
			);
			return {
				unblockedHtml: page.html,
				cookies: page.cookies,
				cleared: true,
				userAgent: page.userAgent,
				acceptLanguage: page.acceptLanguage,
			};
		}

		logger.error(
			"[perimeterx:browser:blocked] target still displaying px-captcha after biometric fallback",
			undefined,
			{
				status: page.status,
			},
		);
		return {
			unblockedHtml: page.html,
			cookies: page.cookies,
			cleared: false,
			userAgent: page.userAgent,
			acceptLanguage: page.acceptLanguage,
		};
	};

	const solve = async (
		url: string,
		options?: TScrapeOptions,
	): Promise<TSolverOutcome> => {
		const outcome = await harvestTokensWithBrowser(url, options);
		return outcome;
	};

	return {
		vendor: vendor,
		detects: detects,
		solve: solve,
	};
};
