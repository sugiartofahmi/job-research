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

export type TNativeSolverDeps = {
	browser: IBrowserClient;
	transport?: ITransportClient;
	cache: ICache;
	logger: ILogger;
};

const GENERIC_ANTI_MODAL_CSS = `
	.contextual-sign-in-modal,
	.modal__outlet,
	#artdeco-modal-outlet,
	[data-modal],
	.modal-wormhole,
	.sign-in-modal,
	.modal-backdrop,
	.modal__overlay,
	div[data-view-name*="sign-in-modal"],
	section[data-view-name*="sign-in-modal"] {
		display: none !important;
		opacity: 0 !important;
		pointer-events: none !important;
		visibility: hidden !important;
	}
	body {
		overflow: auto !important;
	}
`;

const GENERIC_ANTI_MODAL_SCRIPT = `
	(() => {
		const style = document.createElement("style");
		style.id = "scraper-anti-popup";
		const textNode = document.createTextNode(\`${GENERIC_ANTI_MODAL_CSS}\`);
		style.appendChild(textNode);
		const attach = () => {
			const hasHead = !!document.head;
			if (hasHead) {
				document.head.appendChild(style);
			}
		};
		attach();
		document.addEventListener("DOMContentLoaded", attach);
	})();
`;

const GENERIC_DISMISS_SELECTORS = [
	".contextual-sign-in-modal",
	".modal__outlet",
	"#artdeco-modal-outlet",
	"[data-modal]",
	".modal-wormhole",
	".sign-in-modal",
	".modal-backdrop",
	".modal__overlay",
];

export const createNativeSolver = (
	dependencies: TNativeSolverDeps,
): IChallengeSolver => {
	const vendor = "generic";
	const logger = dependencies.logger;

	const detects = (statusCode: number, html: string): boolean => {
		const isErrorStatus = statusCode >= 400 && statusCode <= 599;
		const isPendingChallenge = statusCode === 202;
		const isCustomBlocked = statusCode === 999;
		const lowerHtml = html.toLowerCase();
		const hasAccessDeniedTitle = lowerHtml.includes(
			"<title>access denied</title>",
		);
		const isSmallAccessDenied = html.length < 4096 && hasAccessDeniedTitle;
		const hasBotOrNotTitle = lowerHtml.includes("<title>bot or not?</title>");
		const hasChallengeForm =
			html.includes('id="challenge-form"') ||
			html.includes('id="challenge-stage"') ||
			html.includes('id="px-captcha"') ||
			html.includes('id="cf-error-details"') ||
			html.includes('class="cf-error-overview"') ||
			isSmallAccessDenied ||
			hasBotOrNotTitle;
		const isStatusBlocked =
			isErrorStatus || isPendingChallenge || isCustomBlocked;
		const isBlocked = isStatusBlocked || hasChallengeForm;
		return isBlocked;
	};

	const harvestCleanHtmlWithBrowser = async (
		url: string,
		options?: TScrapeOptions,
	): Promise<TSolverOutcome> => {
		logger.info("[native:browser] launching camoufox with anti-modal script", {
			url: url,
		});
		const isHeadless = options?.headless ?? true;
		const browserOptions = {
			headless: isHeadless,
			timeoutMs: options?.timeoutMs ?? 45000,
			proxy: options?.proxy,
			cookies: options?.cookies,
			initScript: GENERIC_ANTI_MODAL_SCRIPT,
			dismissSelectors: GENERIC_DISMISS_SELECTORS,
		};

		try {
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
				await dependencies.cache.set(hostname, cookiesToCache, 3600);
			}

			return {
				unblockedHtml: page.html,
				cookies: page.cookies,
				cleared: isSuccess,
				userAgent: page.userAgent,
				acceptLanguage: page.acceptLanguage,
			};
		} catch (error: unknown) {
			const errorMessage =
				error instanceof Error ? error.message : String(error);
			logger.error(
				"[native:browser:error] browser fallback failed",
				undefined,
				{
					error: errorMessage,
				},
			);
			return {
				unblockedHtml: `<html><body><p>Error: ${errorMessage}</p></body></html>`,
				cookies: [],
				cleared: false,
			};
		}
	};

	const solve = async (
		url: string,
		options?: TScrapeOptions,
	): Promise<TSolverOutcome> => {
		const fallbackOutcome = await harvestCleanHtmlWithBrowser(url, options);
		return fallbackOutcome;
	};

	return {
		vendor: vendor,
		detects: detects,
		solve: solve,
	};
};
