import type {
	IChallengeDetector,
	ILlmProvider,
	ILogger,
	TChallengeVendor,
} from "../domain/index.ts";
import { solveArkoseOnPage } from "./arkose/solver.ts";
import { solveCaptchaGridOnPage } from "./captcha/solver.ts";
import {
	type TInteractablePage,
	type TInteractableScope,
	asInteractablePage,
} from "./page-types.ts";
import { solvePerimeterxOnPage } from "./perimeterx/solver.ts";

export type TPageChallengeDetection = {
	hasChallenge: boolean;
	vendor: TChallengeVendor;
};

export type TSolvePageChallengeOptions = {
	detector?: IChallengeDetector;
	aiProvider?: ILlmProvider;
	logger?: ILogger;
	timeoutMs?: number;
};

const clickCheckboxInFrames = async (
	page: TInteractablePage,
	framePatterns: string[],
	checkboxSelectors: string[],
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
		const scopeUrl: string = typeof scope.url === "function" ? scope.url() : "";
		const lowerUrl = scopeUrl.toLowerCase();
		const isTargetFrame = framePatterns.some((pattern) =>
			lowerUrl.includes(pattern),
		);
		if (!isTargetFrame) {
			continue;
		}
		for (const selector of checkboxSelectors) {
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
				const hasBox = !!box;
				if (hasBox) {
					const targetX = box.x + box.width / 2;
					const targetY = box.y + box.height / 2;
					await page.mouse.move(targetX, targetY, { steps: 10 });
					await page.waitForTimeout(150);
				}
				await locator.click();
				await page.waitForTimeout(2500);
				return true;
			} catch (clickError: unknown) {
				const ignored = clickError;
				void ignored;
			}
		}
	}
	return false;
};

export const detectPageChallenge = async (
	rawPage: unknown,
	detector?: IChallengeDetector,
): Promise<TPageChallengeDetection> => {
	const page = asInteractablePage(rawPage);
	const isPageMissing = !page;
	if (isPageMissing) {
		return { hasChallenge: false, vendor: "none" };
	}

	const perimeterxLocator = page.locator(
		"#px-captcha, [id*='px-captcha'], #px-block, iframe[src*='hsprotect.net']",
	);
	const perimeterxCount = await perimeterxLocator.count();
	const hasPerimeterxElement = perimeterxCount > 0;
	if (hasPerimeterxElement) {
		return { hasChallenge: true, vendor: "perimeterx" };
	}

	const arkoseLocator = page.locator(
		"iframe[src*='arkoselabs'], iframe[title*='verification'], #enforcementFrame",
	);
	const arkoseCount = await arkoseLocator.count();
	const hasArkoseElement = arkoseCount > 0;
	if (hasArkoseElement) {
		return { hasChallenge: true, vendor: "arkose" };
	}

	const cloudflareLocator = page.locator(
		"iframe[src*='challenges.cloudflare.com'], #challenge-form, #challenge-stage",
	);
	const cloudflareCount = await cloudflareLocator.count();
	const hasCloudflareElement = cloudflareCount > 0;
	if (hasCloudflareElement) {
		return { hasChallenge: true, vendor: "turnstile" };
	}

	const captchaLocator = page.locator(
		"iframe[src*='recaptcha'], iframe[src*='hcaptcha'], .g-recaptcha, .h-captcha",
	);
	const captchaCount = await captchaLocator.count();
	const hasCaptchaElement = captchaCount > 0;
	if (hasCaptchaElement) {
		return { hasChallenge: true, vendor: "captcha" };
	}

	const framesMethod = page.frames;
	const hasFramesMethod = typeof framesMethod === "function";
	if (hasFramesMethod) {
		const allFrames = framesMethod();
		for (const frame of allFrames) {
			const isDetached =
				typeof frame.isDetached === "function" ? frame.isDetached() : false;
			if (isDetached) {
				continue;
			}
			const frameUrl: string =
				typeof frame.url === "function" ? frame.url() : "";
			const lowerUrl = frameUrl.toLowerCase();
			const hasHsprotect = lowerUrl.includes("hsprotect.net");
			const hasPerimeterx = lowerUrl.includes("perimeterx");
			const isPerimeterxFrame = hasHsprotect || hasPerimeterx;
			if (isPerimeterxFrame) {
				return { hasChallenge: true, vendor: "perimeterx" };
			}
			const hasArkose = lowerUrl.includes("arkoselabs");
			const hasFuncaptcha = lowerUrl.includes("funcaptcha");
			const isArkoseFrame = hasArkose || hasFuncaptcha;
			if (isArkoseFrame) {
				return { hasChallenge: true, vendor: "arkose" };
			}
			const isCloudflareFrame = lowerUrl.includes("challenges.cloudflare.com");
			if (isCloudflareFrame) {
				return { hasChallenge: true, vendor: "turnstile" };
			}
			const hasHcaptcha = lowerUrl.includes("hcaptcha.com");
			const hasRecaptcha = lowerUrl.includes("recaptcha");
			const isCaptchaFrame = hasHcaptcha || hasRecaptcha;
			if (isCaptchaFrame) {
				return { hasChallenge: true, vendor: "captcha" };
			}
		}
	}

	const hasDetector = !!detector;
	if (hasDetector) {
		try {
			const htmlContent = await page.content();
			const detectedVendor = detector.detect(200, htmlContent);
			const isDetected = detectedVendor !== "none";
			if (isDetected) {
				return { hasChallenge: true, vendor: detectedVendor };
			}
		} catch {
			return { hasChallenge: false, vendor: "none" };
		}
	}

	return { hasChallenge: false, vendor: "none" };
};

export const solvePageChallenge = async (
	rawPage: unknown,
	options?: TSolvePageChallengeOptions,
): Promise<boolean> => {
	const page = asInteractablePage(rawPage);
	const isPageMissing = !page;
	if (isPageMissing) {
		return false;
	}
	const timeoutMs = options?.timeoutMs ?? 60000;
	const start = Date.now();

	while (Date.now() - start < timeoutMs) {
		const detection = await detectPageChallenge(page, options?.detector);
		const hasChallenge = detection.hasChallenge;
		if (!hasChallenge) {
			return true;
		}

		const vendor = detection.vendor;
		const isPerimeterxVendor = vendor === "perimeterx";
		const isArkoseVendor = vendor === "arkose";
		const isTurnstileVendor = vendor === "turnstile";
		const isCloudflareVendor = vendor === "cloudflare";
		const isCloudflareOrTurnstileVendor =
			isTurnstileVendor || isCloudflareVendor;
		const isCaptchaVendor = vendor === "captcha";

		if (isPerimeterxVendor) {
			const isPerimeterxCleared = await solvePerimeterxOnPage(page, {
				logger: options?.logger,
				maxHoldMs: 12500,
				maxWaitAfterReleaseMs: 12000,
			});
			if (isPerimeterxCleared) {
				return true;
			}
		} else if (isArkoseVendor) {
			const currentMs = Date.now();
			const elapsedMs = currentMs - start;
			const rawRemaining = timeoutMs - elapsedMs;
			const remainingMs = Math.max(5000, rawRemaining);
			const isArkoseCleared = await solveArkoseOnPage(page, {
				aiProvider: options?.aiProvider,
				logger: options?.logger,
				maxRounds: 8,
				timeoutMs: remainingMs,
			});
			if (isArkoseCleared) {
				return true;
			}
		} else if (isCloudflareOrTurnstileVendor) {
			const cloudflarePatterns = ["challenges.cloudflare.com", "turnstile"];
			const cloudflareSelectors = [
				"input[type='checkbox']",
				"#cf-stage",
				".ctp-checkbox-label",
			];
			await clickCheckboxInFrames(
				page,
				cloudflarePatterns,
				cloudflareSelectors,
			);
		} else if (isCaptchaVendor) {
			const captchaPatterns = ["recaptcha", "hcaptcha"];
			const captchaSelectors = [
				"#recaptcha-anchor",
				".recaptcha-checkbox",
				"#checkbox",
			];
			await clickCheckboxInFrames(page, captchaPatterns, captchaSelectors);
			const aiProvider = options?.aiProvider;
			const hasAiProvider = !!aiProvider;
			if (hasAiProvider) {
				const isGridCleared = await solveCaptchaGridOnPage(page, {
					aiProvider: aiProvider,
					logger: options?.logger,
				});
				if (isGridCleared) {
					return true;
				}
			}
		} else {
			await page.waitForTimeout(2000);
		}

		await page.waitForTimeout(1500);
	}

	const finalDetection = await detectPageChallenge(page, options?.detector);
	const cleared = !finalDetection.hasChallenge;
	return cleared;
};
