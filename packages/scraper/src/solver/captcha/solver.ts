import fs from "node:fs/promises";
import path from "node:path";
import type {
	IBrowserClient,
	ICache,
	IChallengeSolver,
	ILlmProvider,
	ILogger,
	TScrapeOptions,
	TSolverOutcome,
} from "../../domain/index.ts";
import {
	type TBoundingBox,
	type TInteractableElement,
	type TInteractableFrame,
	type TInteractableLocator,
	type TInteractablePage,
	type TInteractableScope,
	asInteractablePage,
} from "../page-types.ts";
import { type TGridBox, cellsFromIndices, resolveGridArea } from "./grid.ts";
import { extractCaptchaHarvestSeed } from "./harvest.ts";
import { makeSolveCaptchaGrid } from "./solve-captcha-grid.ts";
import { makeSolveCaptcha } from "./solve-captcha.ts";

export type TCaptchaSolverDeps = {
	browser: IBrowserClient;
	aiProvider?: ILlmProvider;
	cache: ICache;
	logger: ILogger;
};

export type TChallengeAction = {
	action: "click" | "slide" | "select";
	x?: number;
	y?: number;
	startX?: number;
	startY?: number;
	distanceX?: number;
	points?: Array<{ x: number; y: number }>;
};

const CHALLENGE_SELECTORS = [
	"#challenge-stage",
	".cf-turnstile",
	"#px-captcha",
	".geetest_holder",
	".geetest_wrap",
	".secsdk-captcha-drag-icon",
	".captcha_verify_img--wrapper",
	"#captcha-box",
	"iframe[src*='arkoselabs']",
	"iframe[src*='recaptcha']",
	"iframe[src*='hcaptcha']",
	"iframe[src*='cloudflare']",
	"canvas",
];

const GRID_FRAME_SELECTORS = [
	"iframe[src*='hcaptcha.com'][src*='frame=challenge']",
	"iframe[title*='hCaptcha challenge']",
	"iframe[src*='recaptcha/api2/bframe']",
	"iframe[title*='recaptcha challenge']",
	"iframe[src*='arkoselabs']",
	"iframe[src*='hcaptcha.com']",
	"iframe[title*='hCaptcha']",
];

const GRID_CHECKBOX_SELECTORS = [
	"iframe[src*='hcaptcha.com'][src*='frame=checkbox']",
	"iframe[title*='checkbox for hCaptcha']",
	"iframe[src*='recaptcha/api2/anchor']",
	"iframe[title*='recaptcha anchor']",
];

const GRID_CONTAINER_SELECTORS = [
	"canvas",
	"#task-grid",
	"div[class*='task-grid']",
	"div[class*='challenge-container']",
	"div[class*='image-grid']",
	"div[class*='challenge-view']",
	".geetest_widget",
	"body",
];

const GRID_VERIFY_SELECTORS = [
	"#verify",
	"button[type='submit']",
	"div[class*='button-submit']",
	"div[role='button'][class*='submit']",
	"button[class*='submit']",
];

const GRID_SKIP_SELECTORS = [
	"#skip",
	"button[class*='refresh']",
	"div[class*='button-refresh']",
];

const MAX_GRID_ROUNDS = 5;
const MIN_GRID_CONFIDENCE = 0.4;

export type TGridFrameContext = {
	scope: TInteractableScope;
	isInsideFrame: boolean;
};

const CHALLENGE_FRAME_URL_PATTERNS = [
	"hcaptcha.com",
	"recaptcha/api2/bframe",
	"arkoselabs",
	"funcaptcha",
];

const findDeepestMatchingFrame = (
	page: TInteractablePage,
	urlPatterns: string[],
): TInteractableFrame | null => {
	const hasFramesMethod = typeof page.frames === "function";
	if (!hasFramesMethod) {
		return null;
	}
	const allFrames = typeof page.frames === "function" ? page.frames() : [];
	let bestMatch: TInteractableFrame | null = null;
	for (const frame of allFrames) {
		const isDetached =
			typeof frame.isDetached === "function" ? frame.isDetached() : false;
		if (isDetached) {
			continue;
		}
		const frameUrl: string = typeof frame.url === "function" ? frame.url() : "";
		const lowerUrl = frameUrl.toLowerCase();
		const isCheckboxFrame =
			lowerUrl.includes("frame=checkbox") || lowerUrl.includes("/anchor");
		if (isCheckboxFrame) {
			continue;
		}
		for (const pattern of urlPatterns) {
			const isMatched = lowerUrl.includes(pattern);
			if (isMatched) {
				bestMatch = frame;
			}
		}
	}
	return bestMatch;
};

type TFoundFrame = {
	scope: TInteractableScope;
	selector: string;
};

const findAnyFrame = async (
	page: TInteractablePage,
	selectors: string[],
): Promise<TFoundFrame | null> => {
	const deepFrame = findDeepestMatchingFrame(
		page,
		CHALLENGE_FRAME_URL_PATTERNS,
	);
	const hasDeepFrame = !!deepFrame;
	if (hasDeepFrame) {
		try {
			const bodyLocator = deepFrame.locator("body").first();
			const count = await bodyLocator.count();
			const isVisible = count > 0 ? await bodyLocator.isVisible() : false;
			if (isVisible) {
				const frameUrl =
					typeof deepFrame.url === "function"
						? deepFrame.url()
						: "nested-frame";
				return { scope: deepFrame, selector: frameUrl };
			}
		} catch (nestedFrameError: unknown) {
			const ignored = nestedFrameError;
			void ignored;
		}
	}
	for (const frameSelector of selectors) {
		try {
			const frameLocator = page.frameLocator(frameSelector);
			const bodyLocator = frameLocator.locator("body").first();
			const frameCount = await bodyLocator.count();
			const isFrameReady = frameCount > 0;
			const isVisible = isFrameReady ? await bodyLocator.isVisible() : false;
			const isFrameUsable = isFrameReady && isVisible;
			if (isFrameUsable) {
				return { scope: frameLocator, selector: frameSelector };
			}
		} catch (frameError: unknown) {
			const ignored = frameError;
			void ignored;
		}
	}
	return null;
};

const resolveGridFrameContext = async (
	page: TInteractablePage,
	logger: ILogger,
): Promise<TGridFrameContext | null> => {
	const challengeFrame = await findAnyFrame(page, GRID_FRAME_SELECTORS);
	const hasChallengeFrame = !!challengeFrame;
	if (hasChallengeFrame) {
		logger.debug("[captcha:grid:frame] using challenge iframe", {
			selector: challengeFrame.selector,
		});
		return { scope: challengeFrame.scope, isInsideFrame: true };
	}

	const checkboxFrame = await findAnyFrame(page, GRID_CHECKBOX_SELECTORS);
	const hasCheckboxFrame = !!checkboxFrame;
	if (hasCheckboxFrame) {
		try {
			const checkbox = checkboxFrame.scope.locator("#checkbox").first();
			const checkboxCount = await checkbox.count();
			const hasCheckbox = checkboxCount > 0;
			if (hasCheckbox) {
				logger.info(
					"[captcha:grid:checkbox] clicking checkbox to reveal challenge",
				);
				await checkbox.click();
				await page.waitForTimeout(4000);
				const revealedFrame = await findAnyFrame(page, GRID_FRAME_SELECTORS);
				const hasRevealedFrame = !!revealedFrame;
				if (hasRevealedFrame) {
					return { scope: revealedFrame.scope, isInsideFrame: true };
				}
			}
		} catch (clickError: unknown) {
			const errorMessage =
				clickError instanceof Error ? clickError.message : String(clickError);
			logger.debug("[captcha:grid:checkbox:failed]", { error: errorMessage });
		}
		return { scope: checkboxFrame.scope, isInsideFrame: true };
	}

	return { scope: page, isInsideFrame: false };
};

const resolveGridContainer = async (
	context: TGridFrameContext,
	logger: ILogger,
): Promise<{ element: TInteractableLocator; selector: string } | null> => {
	for (const containerSelector of GRID_CONTAINER_SELECTORS) {
		try {
			const locator = context.scope.locator(containerSelector).first();
			const count = await locator.count();
			const isPresent = count > 0;
			if (!isPresent) {
				continue;
			}
			const isVisible = await locator.isVisible();
			if (!isVisible) {
				continue;
			}
			const box = await locator.boundingBox();
			const hasBox = !!box;
			if (hasBox) {
				const isWide = box.width > 40;
				const isTall = box.height > 40;
				const isValidBox = isWide && isTall;
				if (isValidBox) {
					return { element: locator, selector: containerSelector };
				}
			}
		} catch (containerError: unknown) {
			const errorMessage =
				containerError instanceof Error
					? containerError.message
					: String(containerError);
			logger.debug("[captcha:grid:container:failed]", {
				selector: containerSelector,
				error: errorMessage,
			});
		}
	}
	return null;
};

const readGridPromptText = async (
	context: TGridFrameContext,
	logger: ILogger,
): Promise<string> => {
	const promptSelectors = [
		"#prompt-question",
		"div[class*='prompt-text']",
		"div[class*='prompt-padding']",
		"div[class*='prompt']",
		"h2",
		"span[class*='prompt']",
		"strong",
	];
	for (const promptSelector of promptSelectors) {
		try {
			const locator = context.scope.locator(promptSelector).first();
			const count = await locator.count();
			const isPresent = count > 0;
			if (!isPresent) {
				continue;
			}
			const rawText = await locator.innerText();
			const cleanText = rawText
				.replace(/Please select an image to report\.?/gi, "")
				.replace(/Please try again\.?\s*⚠️?/gi, "")
				.replace(/\s+/g, " ")
				.trim();
			const hasText = cleanText.length > 0;
			if (hasText) {
				return cleanText;
			}
		} catch (promptError: unknown) {
			const errorMessage =
				promptError instanceof Error
					? promptError.message
					: String(promptError);
			logger.debug("[captcha:grid:prompt:failed]", {
				selector: promptSelector,
				error: errorMessage,
			});
		}
	}
	return "";
};

const clickFirstAvailable = async (
	context: TGridFrameContext,
	selectors: string[],
): Promise<boolean> => {
	for (const selector of selectors) {
		try {
			const locator = context.scope.locator(selector).first();
			const count = await locator.count();
			const isPresent = count > 0;
			if (!isPresent) {
				continue;
			}
			const isVisible = await locator.isVisible();
			if (!isVisible) {
				continue;
			}
			await locator.click();
			return true;
		} catch (clickError: unknown) {
			const ignored = clickError;
			void ignored;
		}
	}
	return false;
};

type TNonGridButtonMatch = {
	x: number;
	y: number;
	width: number;
	height: number;
	text: string;
};

const tryClickNonGridChallengeButton = async (
	page: TInteractablePage,
	logger: ILogger,
): Promise<boolean> => {
	const hasEvaluate = typeof page.evaluate === "function";
	if (!hasEvaluate) {
		return false;
	}
	try {
		const buttonMatch = await page.evaluate((): TNonGridButtonMatch | null => {
			const keywords = [
				"verify",
				"human",
				"continue",
				"begin",
				"start",
				"press",
			];
			const selector =
				'button, [role="button"], input[type="submit"], input[type="button"]';
			const elements = document.querySelectorAll(selector);
			const elementList = Array.from(elements);
			for (const element of elementList) {
				const computedStyle = window.getComputedStyle(element);
				const isNotDisplayed = computedStyle.display === "none";
				const isHiddenVisibility = computedStyle.visibility === "hidden";
				const isZeroOpacity = computedStyle.opacity === "0";
				const isHiddenByStyle = isNotDisplayed || isHiddenVisibility;
				const isInvisibleStyle = isHiddenByStyle || isZeroOpacity;
				if (isInvisibleStyle) {
					continue;
				}
				const boundingRect = element.getBoundingClientRect();
				const hasPositiveWidth = boundingRect.width > 0;
				const hasPositiveHeight = boundingRect.height > 0;
				const hasValidDimensions = hasPositiveWidth && hasPositiveHeight;
				if (!hasValidDimensions) {
					continue;
				}
				const isInputElement = element instanceof HTMLInputElement;
				const inputValue = isInputElement ? element.value : "";
				const isHtmlElement = element instanceof HTMLElement;
				const innerTextValue = isHtmlElement ? element.innerText : "";
				const rawTextContent = element.textContent;
				const textContentValue = rawTextContent ?? "";
				const hasInputValue = inputValue.length > 0;
				const hasInnerText = innerTextValue.length > 0;
				let rawLabel = textContentValue;
				if (hasInputValue) {
					rawLabel = inputValue;
				} else if (hasInnerText) {
					rawLabel = innerTextValue;
				}
				const trimmedLabel = rawLabel.trim();
				const lowercaseLabel = trimmedLabel.toLowerCase();
				let hasKeywordMatch = false;
				for (const keyword of keywords) {
					const isKeywordPresent = lowercaseLabel.includes(keyword);
					if (isKeywordPresent) {
						hasKeywordMatch = true;
						break;
					}
				}
				if (hasKeywordMatch) {
					return {
						x: boundingRect.left,
						y: boundingRect.top,
						width: boundingRect.width,
						height: boundingRect.height,
						text: trimmedLabel,
					};
				}
			}
			return null;
		});

		const hasButtonMatch = !!buttonMatch;
		if (!hasButtonMatch) {
			logger.debug("[captcha:non-grid:button-missing]");
			return false;
		}
		const hasPositiveWidth = buttonMatch.width > 0;
		const hasPositiveHeight = buttonMatch.height > 0;
		const hasValidBox = hasPositiveWidth && hasPositiveHeight;
		if (!hasValidBox) {
			return false;
		}
		const mouse = page.mouse;
		const hasMouse = !!mouse;
		if (!hasMouse) {
			return false;
		}
		const centerX = buttonMatch.x + buttonMatch.width / 2;
		const centerY = buttonMatch.y + buttonMatch.height / 2;
		logger.info("[captcha:non-grid:button-click]", {
			text: buttonMatch.text,
			x: centerX,
			y: centerY,
		});
		const moveOptions = { steps: 15 };
		await mouse.move(centerX, centerY, moveOptions);
		await mouse.click(centerX, centerY);
		await page.waitForTimeout(3000);
		return true;
	} catch (buttonError: unknown) {
		const errorMessage =
			buttonError instanceof Error ? buttonError.message : String(buttonError);
		logger.debug("[captcha:non-grid:button-click:failed]", {
			error: errorMessage,
		});
		return false;
	}
};

const solveGridRounds = async (
	page: TInteractablePage,
	logger: ILogger,
	aiProvider: ILlmProvider,
	initialInstruction: string,
	maxRounds = MAX_GRID_ROUNDS,
): Promise<boolean> => {
	let currentInstruction = initialInstruction;
	let consecutiveNonGridRounds = 0;
	let isEarlyExitTriggered = false;
	for (let round = 1; round <= maxRounds; round += 1) {
		await page.waitForTimeout(1500);
		const frameContext = await resolveGridFrameContext(page, logger);
		const isContextMissing = !frameContext;
		if (isContextMissing) {
			return false;
		}

		const targetContainer = await resolveGridContainer(frameContext, logger);
		const isContainerMissing = !targetContainer;
		if (isContainerMissing) {
			logger.debug("[captcha:grid:container-missing]", { round: round });
			return false;
		}

		const domInstruction = await readGridPromptText(frameContext, logger);
		const hasDomInstruction = domInstruction.length > 0;
		const effectiveInstruction = hasDomInstruction
			? domInstruction
			: currentInstruction;

		let screenshotBase64 = "";
		try {
			const elementBuffer = await targetContainer.element.screenshot();
			screenshotBase64 = elementBuffer.toString("base64");
		} catch (screenshotError: unknown) {
			const errorMessage =
				screenshotError instanceof Error
					? screenshotError.message
					: String(screenshotError);
			logger.warn("[captcha:grid:screenshot:failed]", { error: errorMessage });
			return false;
		}

		const solveOptions = {
			instruction: effectiveInstruction,
			mimeType: "image/png",
		};
		const solveCaptchaGrid = makeSolveCaptchaGrid(aiProvider);
		const solveResult = await solveCaptchaGrid(screenshotBase64, solveOptions);
		const isResultMissing = !solveResult;
		if (isResultMissing) {
			logger.info("[captcha:grid:selection] invalid or non-grid selection", {
				round: round,
			});
			return false;
		}
		const selection = solveResult.selection;
		logger.info("[captcha:grid:selection]", {
			round: round,
			isGrid: selection.isGrid,
			rows: selection.rows,
			cols: selection.cols,
			indices: selection.indices,
			confidence: selection.confidence,
			instruction: effectiveInstruction,
		});

		const isGridSelection = selection.isGrid === true;
		if (isGridSelection) {
			consecutiveNonGridRounds = 0;
		} else {
			consecutiveNonGridRounds += 1;
		}
		const isRepeatedNonGrid = consecutiveNonGridRounds >= 2;
		if (isRepeatedNonGrid) {
			logger.info(
				"[captcha:grid:early-exit] non-grid challenge detected consecutively",
				{
					round: round,
					consecutiveNonGridRounds: consecutiveNonGridRounds,
				},
			);
			isEarlyExitTriggered = true;
			break;
		}

		const isConfident = selection.confidence >= MIN_GRID_CONFIDENCE;
		const hasSelectedTiles = selection.indices.length > 0;
		const isGridWithTiles = isGridSelection && hasSelectedTiles;
		const isActionable = isGridWithTiles && isConfident;
		if (!isActionable) {
			logger.info("[captcha:grid:skip] low confidence or no matching tiles", {
				round: round,
			});
			await clickFirstAvailable(frameContext, GRID_SKIP_SELECTORS);
			await page.waitForTimeout(2000);
			continue;
		}

		const containerElement = targetContainer.element;
		let rawBox: TGridBox | null = null;
		try {
			rawBox = await containerElement.boundingBox();
		} catch (boxError: unknown) {
			const errorMessage =
				boxError instanceof Error ? boxError.message : String(boxError);
			logger.debug("[captcha:grid:boundingbox:failed]", {
				error: errorMessage,
			});
		}
		const box = rawBox;
		const isBoxMissing = !box;
		if (isBoxMissing) {
			return false;
		}

		const gridArea = resolveGridArea(box, selection.gridBox);
		const points = cellsFromIndices(
			selection.indices,
			gridArea,
			selection.rows,
			selection.cols,
		);
		logger.info("[captcha:grid:click]", { round: round, points: points });
		for (const point of points) {
			await page.mouse.click(point.x, point.y);
			await page.waitForTimeout(250);
		}

		await clickFirstAvailable(frameContext, GRID_VERIFY_SELECTORS);
		await page.waitForTimeout(2500);

		const isFrameCleared = await isGridFrameCleared(page, logger);
		if (isFrameCleared) {
			logger.info("[captcha:grid:cleared]", { round: round });
			return true;
		}
		currentInstruction = effectiveInstruction;
	}
	if (isEarlyExitTriggered) {
		await tryClickNonGridChallengeButton(page, logger);
	}
	return false;
};

export type TSolveCaptchaGridOnPageOptions = {
	aiProvider: ILlmProvider;
	logger?: ILogger;
	initialInstruction?: string;
	maxRounds?: number;
};

export const isGridFrameCleared = async (
	rawPage: unknown,
	logger?: ILogger,
): Promise<boolean> => {
	const page = asInteractablePage(rawPage);
	const isPageMissing = !page;
	if (isPageMissing) {
		return true;
	}
	const deepFrame = findDeepestMatchingFrame(
		page,
		CHALLENGE_FRAME_URL_PATTERNS,
	);
	const hasDeepFrame = !!deepFrame;
	if (hasDeepFrame) {
		try {
			const bodyLocator = deepFrame.locator("body").first();
			const count = await bodyLocator.count();
			const isVisible = count > 0 ? await bodyLocator.isVisible() : false;
			if (isVisible) {
				return false;
			}
		} catch (nestedFrameError: unknown) {
			const errorMessage =
				nestedFrameError instanceof Error
					? nestedFrameError.message
					: String(nestedFrameError);
			const hasLogger = !!logger;
			if (hasLogger) {
				logger.debug("[captcha:grid:cleared:deep-check]", {
					error: errorMessage,
				});
			}
		}
	}

	const challengeSelectors = [
		"iframe[src*='hcaptcha.com'][src*='frame=challenge']",
		"iframe[title*='hCaptcha challenge']",
		"iframe[src*='recaptcha/api2/bframe']",
		"iframe[title*='recaptcha challenge']",
		"iframe[src*='arkoselabs']",
	];
	for (const frameSelector of challengeSelectors) {
		try {
			const frameElement = page.locator(frameSelector).first();
			const elementCount = await frameElement.count();
			const isMissing = elementCount === 0;
			if (isMissing) {
				continue;
			}
			const isFrameVisible = await frameElement.isVisible();
			if (isFrameVisible) {
				return false;
			}
		} catch (frameError: unknown) {
			const errorMessage =
				frameError instanceof Error ? frameError.message : String(frameError);
			const hasLogger = !!logger;
			if (hasLogger) {
				logger.debug("[captcha:grid:cleared:check:failed]", {
					selector: frameSelector,
					error: errorMessage,
				});
			}
		}
	}
	return true;
};

export const solveCaptchaGridOnPage = async (
	rawPage: unknown,
	options: TSolveCaptchaGridOnPageOptions,
): Promise<boolean> => {
	const page = asInteractablePage(rawPage);
	const isPageMissing = !page;
	if (isPageMissing) {
		return false;
	}
	const noopLogger: ILogger = {
		debug: () => {},
		info: () => {},
		warn: () => {},
		error: () => {},
		child: () => noopLogger,
	};
	const activeLogger = options.logger || noopLogger;
	const instruction =
		options.initialInstruction ||
		"Select every tile that matches the captcha instruction.";
	const maxRounds = options.maxRounds ?? MAX_GRID_ROUNDS;
	const solved = await solveGridRounds(
		page,
		activeLogger,
		options.aiProvider,
		instruction,
		maxRounds,
	);
	return solved;
};

export const parseActionJson = (
	rawText: string,
	logger?: ILogger,
): TChallengeAction | null => {
	try {
		const jsonMatch = rawText.match(/\{[\s\S]*\}/);
		const targetString = jsonMatch ? jsonMatch[0] : rawText;
		const parsed = JSON.parse(targetString);
		const hasAction = typeof parsed.action === "string";
		if (hasAction) {
			return parsed as TChallengeAction;
		}
		return null;
	} catch (parseError: unknown) {
		const errorMessage =
			parseError instanceof Error ? parseError.message : String(parseError);
		const hasLogger = !!logger;
		if (hasLogger) {
			logger.warn("[captcha:parse-action:error]", {
				rawText: rawText,
				error: errorMessage,
			});
		}
		return null;
	}
};

export const createCaptchaSolver = (
	dependencies: TCaptchaSolverDeps,
): IChallengeSolver => {
	const vendor = "captcha";
	const logger = dependencies.logger;

	const detects = (statusCode: number, html: string): boolean => {
		const isBlockedCode =
			statusCode === 403 || statusCode === 429 || statusCode === 503;
		const seed = extractCaptchaHarvestSeed(html);
		const isKnownType = seed.captchaType !== "unknown";
		const hasSitekey = !!seed.sitekey;
		const hasStructuredCaptcha = isKnownType || hasSitekey;
		const isChallengeDetected = isBlockedCode && hasStructuredCaptcha;
		return isChallengeDetected;
	};

	const solve = async (
		url: string,
		options?: TScrapeOptions,
	): Promise<TSolverOutcome> => {
		logger.info(
			"[captcha:solve] executing multimodal ai visual challenge mitigation",
			{
				url: url,
			},
		);
		const parsedUrl = new URL(url);
		const hostname = parsedUrl.hostname;

		const interactionHandler = async (rawPage: unknown): Promise<void> => {
			const page = asInteractablePage(rawPage);
			const isPageMissing = !page;
			if (isPageMissing) {
				return;
			}
			await page.waitForTimeout(2000);

			let activeElement: TInteractableElement | null = null;
			let matchingSelector = "";
			for (const selector of CHALLENGE_SELECTORS) {
				try {
					const element = await page.$(selector);
					const hasElement = !!element;
					if (hasElement) {
						activeElement = element;
						matchingSelector = selector;
						break;
					}
				} catch (selectorError: unknown) {
					const errorMessage =
						selectorError instanceof Error
							? selectorError.message
							: String(selectorError);
					logger.debug("[captcha:selector:failed]", {
						selector: selector,
						error: errorMessage,
					});
				}
			}

			const aiProvider = dependencies.aiProvider;
			const foundElement = activeElement;
			const hasActiveElement = !!foundElement;
			const hasAiProvider = !!aiProvider;
			if (hasActiveElement) {
				if (hasAiProvider) {
					logger.info(
						"[captcha:vision] detected interactive visual challenge element",
						{
							selector: matchingSelector,
						},
					);

					let screenshotBase64 = "";
					let rawBoundingBox: TBoundingBox | null = null;
					try {
						rawBoundingBox = await foundElement.boundingBox();
						const elementBuffer = await foundElement.screenshot();
						screenshotBase64 = elementBuffer.toString("base64");
					} catch (elementError: unknown) {
						const elementErrorMessage =
							elementError instanceof Error
								? elementError.message
								: String(elementError);
						logger.debug("[captcha:elem-screenshot:failed]", {
							error: elementErrorMessage,
						});
						try {
							const pageBuffer = await page.screenshot();
							screenshotBase64 = pageBuffer.toString("base64");
						} catch (pageError: unknown) {
							const pageErrorMessage =
								pageError instanceof Error
									? pageError.message
									: String(pageError);
							logger.debug("[captcha:page-screenshot:failed]", {
								error: pageErrorMessage,
							});
						}
					}

					const hasValidScreenshot = screenshotBase64.length > 0;
					if (hasValidScreenshot) {
						const snapshotBytes = Math.round((screenshotBase64.length * 3) / 4);
						const prompt =
							'Inspect this interactive UI verification component layout. Determine the required user interface interaction: 1) If it contains a horizontal slider widget, calculate the horizontal displacement in pixels: {"action":"slide","startX":25,"startY":25,"distanceX":120}. 2) If it contains an interactive checkbox or verification button, determine its relative center coordinates: {"action":"click","x":20,"y":20}. 3) If it requires clicking target points, identify coordinates: {"action":"select","points":[{"x":30,"y":30}]}. Return ONLY valid JSON.';

						let savedSnapshotPath = "";
						try {
							const currentWorkingDirectory = process.cwd();
							const outputDirectory = path.resolve(
								currentWorkingDirectory,
								"output",
							);
							await fs.mkdir(outputDirectory, { recursive: true });
							savedSnapshotPath = path.resolve(
								outputDirectory,
								"captcha-latest-snapshot.png",
							);
							const imageBuffer = Buffer.from(screenshotBase64, "base64");
							await fs.writeFile(savedSnapshotPath, imageBuffer);
						} catch (saveError: unknown) {
							const saveErrorMessage =
								saveError instanceof Error
									? saveError.message
									: String(saveError);
							logger.debug("[captcha:vision:snapshot-save:failed]", {
								error: saveErrorMessage,
							});
						}

						logger.info(
							"[captcha:vision:input] sending component snapshot to multimodal llm",
							{
								prompt: prompt,
								imageMimeType: "image/png",
								approxBytes: snapshotBytes,
								selector: matchingSelector,
								snapshotFile: savedSnapshotPath,
							},
						);

						const aiOptions = {
							instruction: prompt,
							mimeType: "image/png",
						};

						try {
							const solveCaptcha = makeSolveCaptcha(aiProvider);
							const llmOutput = await solveCaptcha(screenshotBase64, aiOptions);
							const actionPlan = parseActionJson(llmOutput, logger);
							logger.info(
								"[captcha:vision:output] received multimodal llm resolution",
								{
									rawOutput: llmOutput,
									parsedAction: actionPlan,
								},
							);
							const boundingBox = rawBoundingBox;
							const hasActionPlan = !!actionPlan;
							const hasBoundingBox = !!boundingBox;
							if (hasActionPlan) {
								if (hasBoundingBox) {
									const plan = actionPlan;
									const originX = boundingBox.x;
									const originY = boundingBox.y;
									const isSlideAction = plan.action === "slide";
									const isClickAction = plan.action === "click";
									const isSelectAction = plan.action === "select";

									if (isSlideAction) {
										const initialRelativeX = plan.startX || 20;
										const initialRelativeY = plan.startY || 20;
										const startX = originX + initialRelativeX;
										const startY = originY + initialRelativeY;
										const offsetDistance = plan.distanceX || 100;
										const endX = startX + offsetDistance;
										const moveSteps = { steps: 15 };
										await page.mouse.move(startX, startY, moveSteps);
										await page.waitForTimeout(100);
										await page.mouse.down();
										await page.waitForTimeout(150);
										const dragSteps = { steps: 30 };
										await page.mouse.move(endX, startY, dragSteps);
										await page.waitForTimeout(200);
										await page.mouse.up();
									} else if (isClickAction) {
										const clickRelativeX = plan.x || 15;
										const clickRelativeY = plan.y || 15;
										const targetX = originX + clickRelativeX;
										const targetY = originY + clickRelativeY;
										const moveSteps = { steps: 15 };
										await page.mouse.move(targetX, targetY, moveSteps);
										await page.waitForTimeout(100);
										await page.mouse.down();
										await page.waitForTimeout(80);
										await page.mouse.up();
									} else if (isSelectAction) {
										const points = plan.points;
										const hasPoints = Array.isArray(points);
										if (hasPoints) {
											for (const point of points) {
												const targetX = originX + point.x;
												const targetY = originY + point.y;
												await page.mouse.click(targetX, targetY);
												await page.waitForTimeout(300);
											}
										}
									}
								}
							}
						} catch (aiError: unknown) {
							const errorMessage =
								aiError instanceof Error ? aiError.message : String(aiError);
							logger.warn(
								"[captcha:vision:error] ai visual resolution threw error",
								{
									error: errorMessage,
								},
							);
						}
					}
				}
			}

			if (hasAiProvider) {
				logger.info(
					"[captcha:grid] attempting on-the-fly image grid resolution",
				);
				try {
					const gridSolved = await solveGridRounds(
						page,
						logger,
						aiProvider,
						"Select every tile that matches the captcha instruction.",
					);
					logger.info("[captcha:grid] grid resolution finished", {
						solved: gridSolved,
					});
				} catch (gridError: unknown) {
					const gridErrorMessage =
						gridError instanceof Error ? gridError.message : String(gridError);
					logger.warn("[captcha:grid:error] grid resolution threw error", {
						error: gridErrorMessage,
					});
				}
			}

			await page.waitForTimeout(3000);
		};

		const browserOptions = {
			headless: options?.headless ?? true,
			timeoutMs: options?.timeoutMs ?? 45000,
			cookies: options?.cookies,
			interactionHandler: interactionHandler,
		};

		const runnerResult = await dependencies.browser.fetchPage(
			url,
			browserOptions,
		);
		const outcomeCookies = runnerResult.cookies;
		const validCookies = outcomeCookies.filter((cookie) => {
			const isInvalidAbckCookie =
				cookie.name === "_abck" && cookie.value.includes("~-1~");
			const isInvalidBmMiCookie = cookie.name === "bm_mi";
			const isKeptCookie = !isInvalidAbckCookie && !isInvalidBmMiCookie;
			return isKeptCookie;
		});

		const hasValidCookies = validCookies.length > 0;
		if (hasValidCookies) {
			await dependencies.cache.set(hostname, validCookies, 3600);
		}

		const isStillBlocked = detects(runnerResult.status, runnerResult.html);
		const isCleared = runnerResult.status === 200 && !isStillBlocked;

		return {
			unblockedHtml: runnerResult.html,
			cookies: validCookies,
			cleared: isCleared,
		};
	};

	return {
		vendor: vendor,
		detects: detects,
		solve: solve,
	};
};
