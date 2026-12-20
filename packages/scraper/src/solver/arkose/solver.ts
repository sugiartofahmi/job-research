import type {
	IBrowserClient,
	ICache,
	IChallengeSolver,
	ILlmProvider,
	ILogger,
	ITransportClient,
	TCookieItem,
	TScrapeOptions,
	TSolverOutcome,
} from "../../domain/index.ts";
import {
	type TGridBox,
	cellsFromIndices,
	resolveGridArea,
} from "../captcha/grid.ts";
import { makeSolveCaptchaGrid } from "../captcha/solve-captcha-grid.ts";
import { makeSolveCaptcha } from "../captcha/solve-captcha.ts";
import { parseActionJson } from "../captcha/solver.ts";
import {
	type TInteractableFrame,
	type TInteractableLocator,
	type TInteractablePage,
	asInteractablePage,
} from "../page-types.ts";

export type TArkoseSolverDeps = {
	browser: IBrowserClient;
	transport?: ITransportClient;
	aiProvider?: ILlmProvider;
	cache: ICache;
	logger: ILogger;
};

export type TSolveArkoseOnPageOptions = {
	aiProvider?: ILlmProvider;
	logger?: ILogger;
	maxRounds?: number;
	timeoutMs?: number;
};

const ARKOSE_FRAME_PATTERNS = [
	"game-core",
	"arkoselabs",
	"funcaptcha",
	"enforcement",
];

const ARKOSE_VERIFY_BUTTON_SELECTORS = [
	"button[data-theme='home.verifyButton']",
	"#home_children_button",
	"button:has-text('Verify')",
	"button:has-text('Start Puzzle')",
	"button:has-text('Mulai')",
	"button:has-text('Next')",
	"button:has-text('Submit')",
	"button[type='submit']",
];

const ARKOSE_PUZZLE_CONTAINER_SELECTORS = [
	"#game_children_challenge",
	".challenge-container",
	"div[class*='challenge']",
	"img",
	"canvas",
	"body",
];

const ARKOSE_INSTRUCTION_SELECTORS = [
	"#game_children_text",
	"[role='heading']",
	"h2",
	"h1",
	"span[class*='instruction']",
	"p",
];

const findDeepestArkoseFrame = (
	page: TInteractablePage,
): TInteractableFrame | null => {
	const framesMethod = page.frames;
	const hasFramesMethod = !!framesMethod;
	if (!hasFramesMethod) {
		return null;
	}
	const allFrames = framesMethod();
	let deepestFrame: TInteractableFrame | null = null;
	let bestScore = -1;

	for (const frame of allFrames) {
		const isDetached =
			typeof frame.isDetached === "function" ? frame.isDetached() : false;
		if (isDetached) {
			continue;
		}
		const frameUrl: string = typeof frame.url === "function" ? frame.url() : "";
		const lowerUrl = frameUrl.toLowerCase();
		const frameName: string =
			typeof frame.name === "function" ? frame.name() : "";
		const lowerName = frameName.toLowerCase();
		const combined = `${lowerUrl} ${lowerName}`;

		let score = -1;
		for (let index = 0; index < ARKOSE_FRAME_PATTERNS.length; index += 1) {
			const pattern = ARKOSE_FRAME_PATTERNS[index];
			const isMatched = combined.includes(pattern);
			if (isMatched) {
				score = ARKOSE_FRAME_PATTERNS.length - index;
				break;
			}
		}
		const hasMatchScore = score >= 0;
		const isHigherScore = score >= bestScore;
		const isBetter = hasMatchScore && isHigherScore;
		if (isBetter) {
			bestScore = score;
			deepestFrame = frame;
		}
	}
	return deepestFrame;
};

const isArkoseActiveOnPage = async (
	page: TInteractablePage,
): Promise<boolean> => {
	const deepFrame = findDeepestArkoseFrame(page);
	const hasDeepFrame = !!deepFrame;
	if (hasDeepFrame) {
		try {
			const bodyLocator = deepFrame.locator("body").first();
			const count = await bodyLocator.count();
			const hasBody = count > 0;
			if (hasBody) {
				const isBodyVisible = await bodyLocator.isVisible();
				if (isBodyVisible) {
					return true;
				}
			}
		} catch {
			return false;
		}
	}
	try {
		const outerLocator = page
			.locator(
				"iframe[src*='arkoselabs'], #enforcementFrame, iframe[title*='verification']",
			)
			.first();
		const outerCount = await outerLocator.count();
		const hasOuter = outerCount > 0;
		if (hasOuter) {
			const isVisible = await outerLocator.isVisible();
			return isVisible;
		}
	} catch {
		return false;
	}
	return false;
};

const clickArkoseVerifyButton = async (
	page: TInteractablePage,
	frame: TInteractableFrame,
): Promise<boolean> => {
	for (const selector of ARKOSE_VERIFY_BUTTON_SELECTORS) {
		try {
			const button = frame.locator(selector).first();
			const count = await button.count();
			const isMissing = count === 0;
			if (isMissing) {
				continue;
			}
			const isVisible = await button.isVisible();
			if (!isVisible) {
				continue;
			}
			const box = await button.boundingBox();
			const hasBox = !!box;
			if (hasBox) {
				const isWide = box.width > 10;
				const isTall = box.height > 10;
				const isValidBox = isWide && isTall;
				if (isValidBox) {
					const targetX = box.x + box.width / 2;
					const targetY = box.y + box.height / 2;
					await page.mouse.move(targetX, targetY, { steps: 10 });
					await page.waitForTimeout(150);
				}
			}
			await button.click();
			await page.waitForTimeout(2000);
			return true;
		} catch (clickError: unknown) {
			const ignored = clickError;
			void ignored;
		}
	}
	return false;
};

const readArkoseInstruction = async (
	frame: TInteractableFrame,
): Promise<string> => {
	for (const selector of ARKOSE_INSTRUCTION_SELECTORS) {
		try {
			const locator = frame.locator(selector).first();
			const count = await locator.count();
			const isMissing = count === 0;
			if (isMissing) {
				continue;
			}
			const rawText: string = await locator.innerText();
			const cleaned = rawText.replace(/\s+/g, " ").trim();
			const hasInstructionText = cleaned.length > 3;
			if (hasInstructionText) {
				return cleaned;
			}
		} catch (readError: unknown) {
			const ignored = readError;
			void ignored;
		}
	}
	return "";
};

const findArkosePuzzleElement = async (
	frame: TInteractableFrame,
): Promise<{ element: TInteractableLocator; box: TGridBox } | null> => {
	for (const selector of ARKOSE_PUZZLE_CONTAINER_SELECTORS) {
		try {
			const locator = frame.locator(selector).first();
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
				const isWideEnough = box.width >= 80;
				const isTallEnough = box.height >= 80;
				const isPuzzleBox = isWideEnough && isTallEnough;
				if (isPuzzleBox) {
					return { element: locator, box: box };
				}
			}
		} catch (findError: unknown) {
			const ignored = findError;
			void ignored;
		}
	}
	return null;
};

export const solveArkoseOnPage = async (
	rawPage: unknown,
	options?: TSolveArkoseOnPageOptions,
): Promise<boolean> => {
	const page = asInteractablePage(rawPage);
	const isPageMissing = !page;
	if (isPageMissing) {
		return false;
	}
	const logger = options?.logger;
	const aiProvider = options?.aiProvider;
	const maxRounds = options?.maxRounds ?? 8;
	const timeoutMs = options?.timeoutMs ?? 60000;
	const start = Date.now();

	for (let round = 1; round <= maxRounds; round += 1) {
		const elapsed = Date.now() - start;
		const isTimedOut = elapsed >= timeoutMs;
		if (isTimedOut) {
			break;
		}

		const isActive = await isArkoseActiveOnPage(page);
		if (!isActive) {
			return true;
		}

		const activeFrame = findDeepestArkoseFrame(page);
		const isFrameMissing = !activeFrame;
		if (isFrameMissing) {
			await page.waitForTimeout(1500);
			continue;
		}

		const isEntryClicked = await clickArkoseVerifyButton(page, activeFrame);
		if (isEntryClicked) {
			const isStillActiveAfterClick = await isArkoseActiveOnPage(page);
			if (!isStillActiveAfterClick) {
				return true;
			}
		}

		const hasAiProvider = !!aiProvider;
		if (!hasAiProvider) {
			await page.waitForTimeout(2000);
			continue;
		}

		const puzzleTarget = await findArkosePuzzleElement(activeFrame);
		const isPuzzleMissing = !puzzleTarget;
		if (isPuzzleMissing) {
			await page.waitForTimeout(1500);
			continue;
		}

		let screenshotBase64 = "";
		try {
			const screenshotBuffer = await puzzleTarget.element.screenshot();
			screenshotBase64 = screenshotBuffer.toString("base64");
		} catch {
			try {
				const pageBuffer = await page.screenshot();
				screenshotBase64 = pageBuffer.toString("base64");
			} catch {
				await page.waitForTimeout(1500);
				continue;
			}
		}

		const instruction = await readArkoseInstruction(activeFrame);
		const effectiveInstruction =
			instruction.length > 0
				? instruction
				: "Solve this Arkose FunCaptcha visual puzzle.";

		try {
			const gridOptions = {
				instruction: effectiveInstruction,
				mimeType: "image/png",
				minTiles: 2,
				maxTiles: 12,
			};
			const solveCaptchaGrid = makeSolveCaptchaGrid(aiProvider);
			const gridResult = await solveCaptchaGrid(screenshotBase64, gridOptions);
			const selection = gridResult?.selection;
			const hasSelection = !!selection;
			if (hasSelection) {
				const isGridSelection = selection.isGrid;
				const hasIndices = selection.indices.length > 0;
				const isConfident = selection.confidence >= 0.4;
				const isGridActionable = isGridSelection && hasIndices;
				const isGridClickable = isGridActionable && isConfident;
				if (isGridClickable) {
					const gridArea = resolveGridArea(puzzleTarget.box, selection.gridBox);
					const points = cellsFromIndices(
						selection.indices,
						gridArea,
						selection.rows,
						selection.cols,
					);
					const hasLogger = !!logger;
					if (hasLogger) {
						logger.info("[arkose:grid:click]", {
							round: round,
							instruction: effectiveInstruction,
							indices: selection.indices,
						});
					}
					for (const point of points) {
						await page.mouse.move(point.x, point.y, { steps: 10 });
						await page.waitForTimeout(120);
						await page.mouse.click(point.x, point.y);
						await page.waitForTimeout(350);
					}
					await page.waitForTimeout(2000);
					continue;
				}
			}

			const visualPrompt = `Instruction: ${effectiveInstruction}. Determine the exact relative (x, y) pixel coordinate to click inside this image to solve or advance the puzzle. Return ONLY JSON: {"action":"click","x":100,"y":100}.`;
			const visualOptions = {
				instruction: visualPrompt,
				mimeType: "image/png",
			};
			const solveCaptcha = makeSolveCaptcha(aiProvider);
			const rawVisual = await solveCaptcha(screenshotBase64, visualOptions);
			const actionPlan = parseActionJson(rawVisual, logger);
			const hasActionPlan = !!actionPlan;
			if (hasActionPlan) {
				const isClickAction = actionPlan.action === "click";
				const actionX = actionPlan.x;
				const actionY = actionPlan.y;
				const hasX = typeof actionX === "number";
				const hasY = typeof actionY === "number";
				if (isClickAction) {
					if (hasX) {
						if (hasY) {
							const targetX = puzzleTarget.box.x + actionX;
							const targetY = puzzleTarget.box.y + actionY;
							await page.mouse.move(targetX, targetY, { steps: 12 });
							await page.waitForTimeout(120);
							await page.mouse.click(targetX, targetY);
							await page.waitForTimeout(2000);
						}
					}
				}
			}
		} catch (solveError: unknown) {
			const errorMessage =
				solveError instanceof Error ? solveError.message : String(solveError);
			const hasLogger = !!logger;
			if (hasLogger) {
				logger.warn("[arkose:round:error]", {
					round: round,
					error: errorMessage,
				});
			}
			await page.waitForTimeout(1500);
		}
	}

	const finalStillActive = await isArkoseActiveOnPage(page);
	const cleared = !finalStillActive;
	return cleared;
};

export const createArkoseSolver = (
	dependencies: TArkoseSolverDeps,
): IChallengeSolver => {
	const vendor = "arkose";
	const logger = dependencies.logger;

	const detects = (statusCode: number, html: string): boolean => {
		const lower = html.toLowerCase();
		const hasEnforcement =
			lower.includes("arkoselabs") ||
			lower.includes("funcaptcha") ||
			lower.includes("enforcement.js") ||
			lower.includes("enforcementframe");
		const isBlockedCode = statusCode === 403 || statusCode === 429;
		const isArkoseChallenge =
			hasEnforcement && (isBlockedCode || statusCode === 200);
		return isArkoseChallenge;
	};

	const solve = async (
		url: string,
		options?: TScrapeOptions,
	): Promise<TSolverOutcome> => {
		logger.info("[arkose:solve] initiating arkose labs funcaptcha mitigation", {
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
					"[arkose:pure-http:cache] probing target with cached cookies",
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
				logger.warn("[arkose:pure-http:cache-failed] falling back to probe", {
					error: cacheErrorMessage,
				});
			}
		}

		if (hasTransport) {
			try {
				logger.info("[arkose:pure-http] probing target via transport", {
					url: url,
				});
				const initialResponse = await transport.fetch(url, options);
				const isBlocked = detects(initialResponse.status, initialResponse.body);
				const isOkStatus = initialResponse.status === 200;
				const isPureSuccess = !isBlocked && isOkStatus;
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
			} catch (pureHttpError: unknown) {
				const errorMessage =
					pureHttpError instanceof Error
						? pureHttpError.message
						: String(pureHttpError);
				logger.warn("[arkose:pure-http:failed] falling back to browser", {
					error: errorMessage,
				});
			}
		}

		logger.info("[arkose:solve] launching camoufox for arkose labs", {
			url: url,
		});
		const interactionHandler = async (page: unknown): Promise<void> => {
			const pageSolveOptions: TSolveArkoseOnPageOptions = {
				aiProvider: dependencies.aiProvider,
				logger: logger,
				maxRounds: 8,
				timeoutMs: options?.timeoutMs ?? 60000,
			};
			await solveArkoseOnPage(page, pageSolveOptions);
		};
		const browserOptions = {
			headless: options?.headless ?? true,
			timeoutMs: options?.timeoutMs ?? 60000,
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
