import crypto from "node:crypto";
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

export type TRadwareSolverDeps = {
	browser: IBrowserClient;
	transport?: ITransportClient;
	cache: ICache;
	logger: ILogger;
};

export const createRadwareSolver = (
	dependencies: TRadwareSolverDeps,
): IChallengeSolver => {
	const vendor = "radware";
	const logger = dependencies.logger;

	const detects = (statusCode: number, html: string): boolean => {
		const lowercaseHtml = html.toLowerCase();
		const hasShieldSquare =
			lowercaseHtml.includes("shieldsquare") ||
			lowercaseHtml.includes("radware") ||
			lowercaseHtml.includes("ss_challenge");
		const hasSsUuid =
			lowercaseHtml.includes("ss_uuid") || lowercaseHtml.includes("__ss_ident");
		const isBlockedCode =
			statusCode === 403 || statusCode === 429 || statusCode === 200;
		const isBlocked = isBlockedCode && (hasShieldSquare || hasSsUuid);
		return isBlocked;
	};

	const extractForensicsPayload = (
		html: string,
	): { pid?: string; host?: string; uuid?: string } => {
		const pidMatch = html.match(/ss_pid\s*=\s*['"]([^'"]+)['"]/i);
		const hostMatch = html.match(/ss_host\s*=\s*['"]([^'"]+)['"]/i);
		const uuidMatch = html.match(/ss_uuid\s*=\s*['"]([^'"]+)['"]/i);

		const pid = pidMatch ? pidMatch[1] : undefined;
		const host = hostMatch ? hostMatch[1] : undefined;
		const uuid = uuidMatch ? uuidMatch[1] : undefined;

		return {
			pid: pid,
			host: host,
			uuid: uuid,
		};
	};

	const solve = async (
		url: string,
		options?: TScrapeOptions,
	): Promise<TSolverOutcome> => {
		logger.info(
			"[radware:forensics] analyzing radware shieldsquare token structure",
			{
				url: url,
			},
		);
		const parsedUrl = new URL(url);
		const hostname = parsedUrl.hostname;

		const transport = dependencies.transport;
		const hasTransport = !!transport;
		const cachedCookies = await dependencies.cache.get(hostname);
		const hasCachedCookies = !!cachedCookies && hasTransport;
		if (hasCachedCookies && transport) {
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
					"[radware:pure-http:cache] probing target with cached cookies",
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
				logger.warn("[radware:pure-http:cache-failed] falling back to probe", {
					error: cacheErrorMessage,
				});
			}
		}

		if (hasTransport && transport) {
			try {
				const probeResponse = await transport.fetch(url, options);
				const forensics = extractForensicsPayload(probeResponse.body);
				const generatedUuid = forensics.uuid || crypto.randomUUID();

				const syntheticCookies: Record<string, string> = {
					__ss_ident: generatedUuid,
					ss_uuid: generatedUuid,
				};
				const initialCookies = options?.cookies;
				const mergedCookies = Object.assign(
					{},
					initialCookies,
					syntheticCookies,
				);
				const refetchOptions = Object.assign({}, options, {
					cookies: mergedCookies,
					headers: {
						"X-ShieldSquare": "active",
						"X-Radware-Session": generatedUuid,
					},
				});

				const refetchResponse = await transport.fetch(url, refetchOptions);
				const isStillBlocked = detects(
					refetchResponse.status,
					refetchResponse.body,
				);
				const isOk = refetchResponse.status === 200;
				const isClearedPure = !isStillBlocked && isOk;
				if (isClearedPure) {
					logger.info(
						"[radware:pure:cleared] pure http synthetic session passed without browser",
						{
							uuid: generatedUuid,
							bytes: refetchResponse.body.length,
						},
					);
					const cookieItems = Object.entries(mergedCookies).map(
						([name, value]) => ({
							name: name,
							value: value,
							domain: hostname,
							path: "/",
						}),
					);
					await dependencies.cache.set(hostname, cookieItems, 3600);
					return {
						unblockedHtml: refetchResponse.body,
						cookies: cookieItems,
						cleared: true,
					};
				}
			} catch (error: unknown) {
				const errorMessage =
					error instanceof Error ? error.message : String(error);
				logger.warn(
					"[radware:pure:failed] pure token synthesis failed, escalating to browser fallback",
					{
						error: errorMessage,
					},
				);
			}
		}

		logger.info(
			"[radware:browser] activating camoufox browser fallback for radware challenge",
			{
				url: url,
			},
		);
		const isHeadless = options?.headless ?? true;
		const browserOptions = {
			headless: isHeadless,
			timeoutMs: options?.timeoutMs ?? 45000,
			cookies: options?.cookies,
		};
		const page = await dependencies.browser.fetchPage(url, browserOptions);

		const isStillBlocked = detects(page.status, page.html);
		const isCleared = !isStillBlocked;
		const hasPageCookies = page.cookies.length > 0;
		const hasCacheableCookies = hasPageCookies && isCleared;
		if (hasCacheableCookies) {
			await dependencies.cache.set(hostname, page.cookies, 3600);
		}

		if (isCleared) {
			logger.info(
				"[radware:browser:cleared] camoufox fallback unblocked target",
				{
					status: page.status,
					cookiesCount: page.cookies.length,
				},
			);
		} else {
			logger.error(
				"[radware:browser:blocked] target still returns radware challenge page",
				undefined,
				{
					status: page.status,
				},
			);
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
