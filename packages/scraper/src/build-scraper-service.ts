import type { TCacheClient } from "@app/cache";
import { loggerCreate, type TLogger } from "@app/logger";
import {
	createCamoufoxClient,
	type TCamoufoxClientOptions,
} from "./browser/runner.ts";
import { classifyPage } from "./classify-page.ts";
import {
	CHALLENGE_VENDOR,
	HTTP_STATUS_OK,
	MAX_CHALLENGE_PASSES,
	PAGE_CLASSIFICATION,
	SCRAPER_DEFAULT_LOG_ENV,
	SCRAPER_ERROR_CODE,
	SCRAPER_ERROR_MESSAGE,
	SCRAPER_LOGGER_SERVICE,
} from "./constants.ts";
import {
	adaptLogger,
	CACHED_USER_AGENT_KEY,
	type IBrowserClient,
	type ICache,
	type ILogger,
	type ILlmProvider,
	type TChallengeVendor,
	type TCookieItem,
	type THostPacingConfig,
	type TScrapeOptions,
} from "./domain/index.ts";
import { ScraperError } from "./errors.ts";
import { createHostPacer } from "./host-pacer.ts";
import { normalizeHtmlToMarkdown } from "./html-normalizer.ts";
import { createRedisScraperCache } from "./session-cache.ts";
import { buildChallengeService } from "./solver/build-challenge-service.ts";
import type { TNormalizedPage, TPageClassification } from "./types.ts";

export type TBuildScraperServiceConfig = {
	cacheClient: TCacheClient;
	logger?: TLogger;
	aiProvider?: ILlmProvider;
	camoufox?: TCamoufoxClientOptions;
	hostPacing?: THostPacingConfig;
	browserClient?: IBrowserClient;
	minContentChars?: number;
};

export type TScrapePageResult = {
	url: string;
	finalUrl: string;
	status: number;
	html: string;
	vendor: TChallengeVendor;
	cookies: readonly TCookieItem[];
	normalized: TNormalizedPage;
	classification: TPageClassification;
};

export type TScraperService = {
	scrapePage: (
		url: string,
		options?: TScrapeOptions,
	) => Promise<TScrapePageResult>;
	close: () => Promise<void>;
};

const filterPublicCookies = (
	rawMap: Record<string, string>,
): Record<string, string> => {
	const result: Record<string, string> = {};
	const entries = Object.entries(rawMap);
	for (const [cookieName, cookieValue] of entries) {
		const isMetaKey = cookieName === CACHED_USER_AGENT_KEY;
		if (!isMetaKey) {
			result[cookieName] = cookieValue;
		}
	}
	return result;
};

const parseHttpUrl = (rawUrl: string): URL => {
	const trimmed = rawUrl.trim();
	const isEmpty = trimmed.length === 0;
	if (isEmpty) {
		throw new ScraperError(
			SCRAPER_ERROR_CODE.INVALID_URL,
			SCRAPER_ERROR_MESSAGE.EMPTY_URL,
		);
	}
	const isValidUrl = URL.canParse(trimmed);
	if (!isValidUrl) {
		throw new ScraperError(
			SCRAPER_ERROR_CODE.INVALID_URL,
			`Invalid URL: ${trimmed}`,
		);
	}
	return new URL(trimmed);
};

export const buildScraperService = (
	config: TBuildScraperServiceConfig,
): TScraperService => {
	const baseLogger =
		config.logger ??
		loggerCreate({
			service: SCRAPER_LOGGER_SERVICE,
			env: SCRAPER_DEFAULT_LOG_ENV,
		});
	const logger: ILogger = adaptLogger(baseLogger);
	const cache: ICache = createRedisScraperCache(config.cacheClient);
	const browser: IBrowserClient =
		config.browserClient ??
		createCamoufoxClient({
			maxPoolSize: 1,
			logger,
			...config.camoufox,
		});
	const challengeService = buildChallengeService({
		browser,
		cache,
		logger,
		aiProvider: config.aiProvider,
	});
	const hostPacer = createHostPacer(config.hostPacing);

	const scrapePage = async (
		url: string,
		options?: TScrapeOptions,
	): Promise<TScrapePageResult> => {
		const parsedUrl = parseHttpUrl(url);
		const hostname = parsedUrl.hostname;
		const releasePacer = await hostPacer.acquire(hostname, options?.signal);

		try {
			const cachedMap = await cache.get(hostname);
			const mergedCookies: Record<string, string> = {};
			const hasCachedMap = !!cachedMap;
			if (hasCachedMap) {
				Object.assign(mergedCookies, filterPublicCookies(cachedMap));
			}
			const optionCookies = options?.cookies;
			const hasOptionCookies = !!optionCookies;
			if (hasOptionCookies) {
				Object.assign(mergedCookies, optionCookies);
			}

			const snapshot = await browser.fetchPage(parsedUrl.toString(), {
				headless: options?.headless ?? true,
				timeoutMs: options?.timeoutMs,
				proxy: options?.proxy,
				referer: options?.referer,
				cookies: mergedCookies,
				fingerprint: options?.fingerprint,
			});

			let activeHtml = snapshot.html;
			let activeStatus = snapshot.status;
			let activeCookies = snapshot.cookies;
			let detectedVendor = challengeService.detector.detect(
				activeStatus,
				activeHtml,
			);

			for (
				let passIndex = 0;
				passIndex < MAX_CHALLENGE_PASSES;
				passIndex += 1
			) {
				const isUnblocked = detectedVendor === CHALLENGE_VENDOR.NONE;
				if (isUnblocked) {
					break;
				}

				const solver = challengeService.solvers.get(detectedVendor);
				const outcome = await solver.solve(snapshot.url, {
					...options,
					cookies: mergedCookies,
				});
				activeHtml = outcome.unblockedHtml;
				activeCookies = outcome.cookies;
				if (outcome.cleared) {
					activeStatus = HTTP_STATUS_OK;
					detectedVendor = CHALLENGE_VENDOR.NONE;
					break;
				}
				detectedVendor = challengeService.detector.detect(
					activeStatus,
					activeHtml,
				);
			}

			const normalized = normalizeHtmlToMarkdown(activeHtml);
			const classification = classifyPage({
				status: activeStatus,
				finalUrl: snapshot.url,
				vendor: detectedVendor,
				pageTitle: normalized.pageTitle,
				markdown: normalized.markdown,
				minContentChars: config.minContentChars,
			});

			const isSuccess = classification.status === PAGE_CLASSIFICATION.SUCCESS;
			const hasCookiesToSave = activeCookies.length > 0;
			const shouldCacheCookies = isSuccess && hasCookiesToSave;
			if (shouldCacheCookies) {
				await cache.set(hostname, activeCookies);
			}

			return {
				url: parsedUrl.toString(),
				finalUrl: snapshot.url,
				status: activeStatus,
				html: activeHtml,
				vendor: detectedVendor,
				cookies: activeCookies,
				normalized,
				classification,
			};
		} finally {
			releasePacer();
		}
	};

	const close = async (): Promise<void> => {
		const hasClose = typeof browser.close === "function";
		if (hasClose && browser.close) {
			await browser.close();
		}
	};

	return {
		scrapePage,
		close,
	};
};
