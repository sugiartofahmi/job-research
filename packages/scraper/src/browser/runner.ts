import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { loggerCreate } from "@app/logger";
import {
	SCRAPER_DEFAULT_LOG_ENV,
	SCRAPER_LOGGER_SERVICE,
} from "../constants.ts";
import {
	adaptLogger,
	type IBrowserClient,
	type IFingerprintRotator,
	type ILogger,
	type TBrowserOptions,
	type TCookieItem,
	type TFingerprintProfile,
	type TPageSnapshot,
} from "../domain/index.ts";
import {
	type Browser,
	type BrowserContext,
	type BrowserContextOptions,
	type Response as PlaywrightResponse,
	firefox,
} from "playwright-core";
import {
	type TBuildCamoufoxConfigOptions,
	buildCamoufoxLaunchConfig,
} from "./camoufox-config.ts";
import { createFingerprintRotator } from "./fingerprint.ts";

export type TCamoufoxClientOptions = {
	executablePath?: string;
	fingerprintRotator?: IFingerprintRotator;
	logger?: ILogger;
	maxPoolSize?: number;
};

const normalizeHostDomain = (rawHost: string): string => {
	const lowercaseHost = rawHost.toLowerCase();
	const withoutLeadingDot = lowercaseHost.replace(/^\.+/, "");
	const withoutWwwPrefix = withoutLeadingDot.replace(/^www\./, "");
	return withoutWwwPrefix;
};

const extractRootHostname = (rawUrl: string): string => {
	try {
		const parsedUrl = new URL(rawUrl);
		const hostname = parsedUrl.hostname;
		const normalizedHostname = normalizeHostDomain(hostname);
		return normalizedHostname;
	} catch {
		return "";
	}
};

const isCookieMatchingHost = (
	cookieDomain: string,
	rootHostname: string,
): boolean => {
	const hasValidRoot = rootHostname.length > 0;
	const isMissingRoot = !hasValidRoot;
	if (isMissingRoot) {
		return false;
	}
	const normalizedCookieDomain = normalizeHostDomain(cookieDomain);
	const hasValidCookieDomain = normalizedCookieDomain.length > 0;
	const isMissingCookieDomain = !hasValidCookieDomain;
	if (isMissingCookieDomain) {
		return false;
	}
	const isExactMatch = normalizedCookieDomain === rootHostname;
	const dottedCookieSuffix = `.${normalizedCookieDomain}`;
	const isSubdomainOfCookie = rootHostname.endsWith(dottedCookieSuffix);
	const dottedRootSuffix = `.${rootHostname}`;
	const isCookieSubdomainOfRoot =
		normalizedCookieDomain.endsWith(dottedRootSuffix);
	const isSubdomainMatch = isSubdomainOfCookie || isCookieSubdomainOfRoot;
	const isMatch = isExactMatch || isSubdomainMatch;
	return isMatch;
};

export const resolveDefaultCamoufoxPath = (): string => {
	const environmentPath = process.env.SCRAPER_CAMOUFOX_PATH;
	const isEnvironmentPathString = typeof environmentPath === "string";
	if (isEnvironmentPathString) {
		const isExistingEnvironmentPath = fs.existsSync(environmentPath);
		if (isExistingEnvironmentPath) {
			return environmentPath;
		}
	}

	const homeDirectory = os.homedir();
	const baseDirectory = path.join(
		homeDirectory,
		".cache/camoufox/browsers/official",
	);
	const hasBaseDirectory = fs.existsSync(baseDirectory);
	if (hasBaseDirectory) {
		const entries = fs.readdirSync(baseDirectory);
		const sortedEntries = entries.slice().sort().reverse();
		for (const entry of sortedEntries) {
			const candidate = path.join(baseDirectory, entry, "camoufox");
			const hasCandidate = fs.existsSync(candidate);
			if (hasCandidate) {
				return candidate;
			}
		}
	}

	return "firefox";
};

export type TPoolBrowser = {
	isConnected: () => boolean;
	close: () => Promise<void>;
};

export type TCreateBrowserPoolOptions<TBrowser extends TPoolBrowser = Browser> =
	{
		maxPoolSize: number;
		launchBrowser: (config: TBuildCamoufoxConfigOptions) => Promise<TBrowser>;
		logger: ILogger;
	};

export type TBrowserPool<TBrowser extends TPoolBrowser = Browser> = {
	acquire: (
		poolKey: string,
		config: TBuildCamoufoxConfigOptions,
	) => Promise<TBrowser>;
	release: (browser: TBrowser) => Promise<void>;
	closeAll: () => Promise<void>;
};

export const createBrowserPool = <TBrowser extends TPoolBrowser = Browser>(
	options: TCreateBrowserPoolOptions<TBrowser>,
): TBrowserPool<TBrowser> => {
	const isFinitePoolSize = Number.isFinite(options.maxPoolSize);
	const normalizedPoolSize = isFinitePoolSize
		? Math.floor(options.maxPoolSize)
		: 1;
	const maxPoolSize = Math.max(1, normalizedPoolSize);
	const logger = options.logger;

	const browserPool = new Map<string, TBrowser>();
	const pendingLaunches = new Map<string, Promise<TBrowser>>();
	const activeContextCount = new Map<TBrowser, number>();
	const deferredCloseBrowsers = new Set<TBrowser>();

	const incrementActiveContext = (browser: TBrowser): void => {
		const currentCount = activeContextCount.get(browser) ?? 0;
		const nextCount = currentCount + 1;
		activeContextCount.set(browser, nextCount);
	};

	const closeBrowserSafely = async (
		browser: TBrowser,
		logTag: string,
	): Promise<void> => {
		try {
			await browser.close();
		} catch (closeError: unknown) {
			const errorMessage =
				closeError instanceof Error ? closeError.message : String(closeError);
			logger.debug(logTag, { error: errorMessage });
		}
	};

	const evictOldestIfFull = async (): Promise<void> => {
		while (browserPool.size >= maxPoolSize) {
			const poolKeysIterator = browserPool.keys();
			const firstKeyEntry = poolKeysIterator.next();
			const oldestKey = firstKeyEntry.value;
			const hasOldestKey = typeof oldestKey === "string";
			const isMissingOldestKey = !hasOldestKey;
			if (isMissingOldestKey) {
				break;
			}
			const evictedBrowser = browserPool.get(oldestKey);
			browserPool.delete(oldestKey);
			const hasEvictedBrowser = !!evictedBrowser;
			if (hasEvictedBrowser) {
				const evictedActiveCount = activeContextCount.get(evictedBrowser) ?? 0;
				const isEvictedBrowserIdle = evictedActiveCount === 0;
				if (isEvictedBrowserIdle) {
					activeContextCount.delete(evictedBrowser);
					await closeBrowserSafely(
						evictedBrowser,
						"[camoufox:pool:evict-close-error]",
					);
				} else {
					deferredCloseBrowsers.add(evictedBrowser);
				}
			}
		}
	};

	const launchAndRegisterBrowser = async (
		poolKey: string,
		config: TBuildCamoufoxConfigOptions,
	): Promise<TBrowser> => {
		const launchedBrowser = await options.launchBrowser(config);
		await evictOldestIfFull();
		browserPool.set(poolKey, launchedBrowser);
		return launchedBrowser;
	};

	const acquire = async (
		poolKey: string,
		config: TBuildCamoufoxConfigOptions,
	): Promise<TBrowser> => {
		const existing = browserPool.get(poolKey);
		const hasExistingBrowser = !!existing;
		if (hasExistingBrowser) {
			const isConnected = existing.isConnected();
			if (isConnected) {
				browserPool.delete(poolKey);
				browserPool.set(poolKey, existing);
				incrementActiveContext(existing);
				return existing;
			}
			browserPool.delete(poolKey);
			const disconnectedActiveCount = activeContextCount.get(existing) ?? 0;
			const isDisconnectedIdle = disconnectedActiveCount === 0;
			if (isDisconnectedIdle) {
				activeContextCount.delete(existing);
			}
		}

		const pendingLaunch = pendingLaunches.get(poolKey);
		const hasPendingLaunch = !!pendingLaunch;
		if (hasPendingLaunch) {
			const awaitedBrowser = await pendingLaunch;
			incrementActiveContext(awaitedBrowser);
			return awaitedBrowser;
		}

		const launchPromise = launchAndRegisterBrowser(poolKey, config);
		pendingLaunches.set(poolKey, launchPromise);
		try {
			const launchedBrowser = await launchPromise;
			incrementActiveContext(launchedBrowser);
			return launchedBrowser;
		} finally {
			pendingLaunches.delete(poolKey);
		}
	};

	const release = async (browser: TBrowser): Promise<void> => {
		const currentCount = activeContextCount.get(browser) ?? 0;
		const decrementedCount = currentCount - 1;
		const remainingCount = Math.max(0, decrementedCount);
		const isZeroRemaining = remainingCount === 0;
		if (isZeroRemaining) {
			activeContextCount.delete(browser);
		} else {
			activeContextCount.set(browser, remainingCount);
		}
		const isDeferredClose = deferredCloseBrowsers.has(browser);
		const isDeferredCloseReady = isZeroRemaining && isDeferredClose;
		if (isDeferredCloseReady) {
			deferredCloseBrowsers.delete(browser);
			await closeBrowserSafely(browser, "[camoufox:pool:deferred-close-error]");
		}
	};

	const closeAll = async (): Promise<void> => {
		const uniqueBrowsers = new Set<TBrowser>();
		const pooledBrowsers = browserPool.values();
		for (const pooledBrowser of pooledBrowsers) {
			uniqueBrowsers.add(pooledBrowser);
		}
		const deferredBrowsers = deferredCloseBrowsers.values();
		for (const deferredBrowser of deferredBrowsers) {
			uniqueBrowsers.add(deferredBrowser);
		}
		browserPool.clear();
		pendingLaunches.clear();
		activeContextCount.clear();
		deferredCloseBrowsers.clear();
		for (const browserInstance of uniqueBrowsers) {
			await closeBrowserSafely(browserInstance, "[camoufox:pool:close-error]");
		}
	};

	return {
		acquire: acquire,
		release: release,
		closeAll: closeAll,
	};
};

export const createCamoufoxClient = (
	clientOptions?: TCamoufoxClientOptions,
): IBrowserClient => {
	const defaultLogger = adaptLogger(
		loggerCreate({
			service: SCRAPER_LOGGER_SERVICE,
			env: SCRAPER_DEFAULT_LOG_ENV,
		}),
	);
	const logger = clientOptions?.logger || defaultLogger;
	const customPath = clientOptions?.executablePath;
	let resolvedPath = resolveDefaultCamoufoxPath();
	const isCustomPathString = typeof customPath === "string";
	if (isCustomPathString) {
		resolvedPath = customPath;
	}

	const customRotator = clientOptions?.fingerprintRotator;
	let rotator = createFingerprintRotator();
	const hasCustomRotator = !!customRotator;
	if (hasCustomRotator) {
		rotator = customRotator;
	}

	const requestedPoolSize = clientOptions?.maxPoolSize ?? 1;
	const isFinitePoolSize = Number.isFinite(requestedPoolSize);
	const normalizedPoolSize = isFinitePoolSize
		? Math.floor(requestedPoolSize)
		: 1;
	const maxPoolSize = Math.max(1, normalizedPoolSize);

	const launchPooledBrowser = async (
		configBuildOptions: TBuildCamoufoxConfigOptions,
	): Promise<Browser> => {
		const launchConfig = await buildCamoufoxLaunchConfig(configBuildOptions);
		const launched = await firefox.launch(launchConfig);
		return launched;
	};

	const browserPool = createBrowserPool({
		maxPoolSize: maxPoolSize,
		launchBrowser: launchPooledBrowser,
		logger: logger,
	});

	const fetchPage = async (
		url: string,
		browserOptions?: TBrowserOptions,
	): Promise<TPageSnapshot> => {
		const isHeadless = browserOptions?.headless ?? true;
		const timeout = browserOptions?.timeoutMs ?? 45000;
		const cleanTargetUrl = url;
		const parsedTarget = new URL(cleanTargetUrl);
		const explicitFingerprint = browserOptions?.fingerprint;
		const hasExplicitFingerprint = !!explicitFingerprint;
		const hasExplicitProfile = hasExplicitFingerprint || hasCustomRotator;

		let activeProfile: TFingerprintProfile | undefined;
		if (hasExplicitFingerprint) {
			activeProfile = explicitFingerprint;
		} else if (hasCustomRotator) {
			activeProfile = rotator.next();
		}

		const resolvedOs = hasExplicitProfile ? activeProfile?.os : undefined;
		const resolvedWebglVendor = hasExplicitProfile
			? activeProfile?.webglVendor
			: undefined;
		const resolvedWebglRenderer = hasExplicitProfile
			? activeProfile?.webglRenderer
			: undefined;
		const profileLocale = hasExplicitProfile
			? activeProfile?.locale
			: undefined;
		const profileTimezoneId = hasExplicitProfile
			? activeProfile?.timezoneId
			: undefined;

		const customLocale =
			browserOptions?.locale ||
			browserOptions?.camoufox?.locale ||
			profileLocale ||
			"en-US";
		const customHumanize =
			browserOptions?.humanize ?? browserOptions?.camoufox?.humanize ?? true;
		const customBlockImages =
			browserOptions?.blockImages ?? browserOptions?.camoufox?.blockImages;
		const customBlockWebRTC =
			browserOptions?.blockWebRTC ?? browserOptions?.camoufox?.blockWebRTC;
		const customBlockWebGL =
			browserOptions?.blockWebGL ?? browserOptions?.camoufox?.blockWebGL;
		const customProxy = browserOptions?.proxy;
		const customTimezoneId =
			browserOptions?.timezoneId ||
			browserOptions?.camoufox?.timezoneId ||
			profileTimezoneId;
		const camoufoxDetails = browserOptions?.camoufox;

		const configBuildOptions = {
			executablePath: resolvedPath,
			headless: isHeadless,
			os: resolvedOs,
			locale: customLocale,
			timezoneId: customTimezoneId,
			humanize: customHumanize,
			blockImages: customBlockImages,
			blockWebRTC: customBlockWebRTC,
			blockWebGL: customBlockWebGL,
			webglVendor: resolvedWebglVendor,
			webglRenderer: resolvedWebglRenderer,
			proxy: customProxy,
			customFingerprint: explicitFingerprint,
			fingerprintSeed: browserOptions?.fingerprintSeed,
			camoufoxOptions: camoufoxDetails,
		};
		const isStringProxy = typeof customProxy === "string";
		const hasCustomProxy = !!customProxy;
		const hasObjectProxy = hasCustomProxy && !isStringProxy;
		let proxyKey = "direct";
		if (isStringProxy) {
			proxyKey = customProxy as string;
		} else if (hasObjectProxy) {
			proxyKey = JSON.stringify(customProxy);
		}
		const localeKey = Array.isArray(customLocale)
			? customLocale.join(",")
			: String(customLocale);
		const poolOsKey = resolvedOs || "native";
		const timezoneKey = customTimezoneId || "host";
		const seedKey = browserOptions?.fingerprintSeed || "default";
		const poolKey = `${String(isHeadless)}|${proxyKey}|${localeKey}|${poolOsKey}|${timezoneKey}|${seedKey}`;
		const browser = await browserPool.acquire(poolKey, configBuildOptions);

		let activeContext: BrowserContext | null = null;
		try {
			const customFingerprint = browserOptions?.fingerprint;
			let contextOptions: BrowserContextOptions = {
				viewport: null,
			};
			const hasCustomFingerprint = !!customFingerprint;
			if (hasCustomFingerprint) {
				const activeViewport = customFingerprint.viewport || null;
				contextOptions = {
					userAgent: customFingerprint.userAgent,
					viewport: activeViewport,
					deviceScaleFactor: customFingerprint.deviceScaleFactor,
					locale: customFingerprint.locale,
					timezoneId: customFingerprint.timezoneId,
				};
			}
			const context = await browser.newContext(contextOptions);
			activeContext = context;

			const optionsCookies = browserOptions?.cookies;
			const hasOptionsCookies = !!optionsCookies;
			if (hasOptionsCookies) {
				const cookieEntries = Object.entries(optionsCookies);
				const cookieList = cookieEntries.map(([cookieName, cookieValue]) => {
					return {
						name: cookieName,
						value: cookieValue,
						url: url,
					};
				});
				await context.addCookies(cookieList);
			}

			const page = await context.newPage();

			const isBlockingHeavyAssets = browserOptions?.blockHeavyAssets !== false;
			if (isBlockingHeavyAssets) {
				await page.route(/\.(?:mp4|webm|m4v)(?:\?|$)/i, (route) => {
					route.abort().catch((abortError: unknown) => {
						logger.debug("[camoufox:route:abort]", {
							error: String(abortError),
						});
					});
				});
			}

			const initScript = browserOptions?.initScript;
			const isInitScriptString = typeof initScript === "string";
			if (isInitScriptString) {
				await page.addInitScript(initScript);
			}

			const originRoot = `${parsedTarget.origin}/`;

			const preNavigationUrl = browserOptions?.preNavigationUrl;
			const isPreNavigationUrlString = typeof preNavigationUrl === "string";
			if (isPreNavigationUrlString) {
				const preNavigationOptions = {
					waitUntil: "domcontentloaded" as const,
					timeout: 20000,
				};
				try {
					await page.goto(preNavigationUrl, preNavigationOptions);
				} catch (preNavigationError) {
					logger.warn("[camoufox:prenav] prenavigation goto threw error", {
						url: preNavigationUrl,
						error: String(preNavigationError),
					});
				}
				await page.waitForTimeout(3000);
				const interactionHandler = browserOptions?.interactionHandler;
				const hasPreInteraction = typeof interactionHandler === "function";
				if (hasPreInteraction) {
					try {
						await interactionHandler(page);
					} catch (preInteractionError) {
						logger.warn("[camoufox:pre-interaction] handler error", {
							error: String(preInteractionError),
						});
					}
				}
				await page.waitForTimeout(2000);
			}

			let latestStatusCode = 200;
			page.on("response", (httpResponse) => {
				const responseFrame = httpResponse.frame();
				const mainFrame = page.mainFrame();
				const isMainFrame = responseFrame === mainFrame;
				const responseRequest = httpResponse.request();
				const isNavigation = responseRequest.isNavigationRequest();
				const resourceType = responseRequest.resourceType();
				const isDocumentResource = resourceType === "document";
				const isMainNavigation = isMainFrame && isNavigation;
				const isMainDocument = isMainNavigation && isDocumentResource;
				if (isMainDocument) {
					latestStatusCode = httpResponse.status();
				}
			});

			const effectiveReferer = browserOptions?.referer;
			const navigationOptions = {
				timeout: timeout,
				waitUntil: "domcontentloaded" as const,
				referer: effectiveReferer,
			};

			let response: PlaywrightResponse | null = null;
			try {
				response = await page.goto(cleanTargetUrl, navigationOptions);
			} catch (navigationError: unknown) {
				const errorMessage =
					navigationError instanceof Error
						? navigationError.message
						: String(navigationError);
				const isBindingAborted = errorMessage.includes("NS_BINDING_ABORTED");
				const isTransient =
					errorMessage.includes("UNKNOWN_HOST") ||
					errorMessage.includes("NET_TIMEOUT") ||
					errorMessage.includes("NET_RESET") ||
					errorMessage.includes("NS_ERROR_NET_RESET");
				if (isBindingAborted) {
					logger.warn(
						"[camoufox:nav:binding-aborted] navigation binding aborted due to redirect, waiting for settled dom",
						{
							url: cleanTargetUrl,
							error: errorMessage,
						},
					);
					const settleWaitOptions = {
						timeout: 20000,
					};
					try {
						await page.waitForLoadState("domcontentloaded", settleWaitOptions);
					} catch (settleError: unknown) {
						const settleErrorMessage =
							settleError instanceof Error
								? settleError.message
								: String(settleError);
						logger.debug("[camoufox:nav:settle-timeout]", {
							error: settleErrorMessage,
						});
					}
					await page.waitForTimeout(2000);
					const currentUrlAfter = page.url();
					const targetPath = parsedTarget.pathname;
					const isTargetReached = currentUrlAfter.includes(targetPath);
					if (!isTargetReached) {
						try {
							response = await page.goto(cleanTargetUrl, navigationOptions);
						} catch (retryError: unknown) {
							const retryErrorMessage =
								retryError instanceof Error
									? retryError.message
									: String(retryError);
							logger.warn("[camoufox:nav:retry:failed]", {
								error: retryErrorMessage,
							});
						}
					}
				} else if (isTransient) {
					logger.warn(
						"[camoufox:nav:transient] retrying after network reset with origin warming",
						{
							url: cleanTargetUrl,
							error: errorMessage,
						},
					);
					try {
						const recoveryOptions = {
							waitUntil: "domcontentloaded" as const,
							timeout: 20000,
						};
						await page.goto(originRoot, recoveryOptions);
					} catch (recoveryError: unknown) {
						const recoveryErrorMessage =
							recoveryError instanceof Error
								? recoveryError.message
								: String(recoveryError);
						logger.warn("[camoufox:recovery:goto:failed]", {
							originUrl: originRoot,
							error: recoveryErrorMessage,
						});
					}
					await page.waitForTimeout(2500);
					response = await page.goto(cleanTargetUrl, navigationOptions);
				} else {
					logger.error(
						"[camoufox:nav:fatal] navigation failed",
						navigationError,
						{
							url: cleanTargetUrl,
						},
					);
					throw navigationError;
				}
			}

			const finalResponse = response;
			const hasResponse = !!finalResponse;
			if (hasResponse) {
				latestStatusCode = finalResponse.status();
			}

			const domWaitOptions = {
				timeout: 15000,
			};
			try {
				await page.waitForLoadState("domcontentloaded", domWaitOptions);
			} catch (domWaitError) {
				const domWaitErrorMessage = String(domWaitError);
				logger.debug("[camoufox:dom] wait timed out", {
					error: domWaitErrorMessage,
				});
			}
			await page.waitForTimeout(2000);

			const interactionHandler = browserOptions?.interactionHandler;
			const hasInteractionHandler = typeof interactionHandler === "function";
			if (hasInteractionHandler) {
				try {
					await interactionHandler(page);
				} catch (interactionError) {
					logger.warn("[camoufox:interaction] handler failed", {
						error: String(interactionError),
					});
				}
				const postInteractionWait = {
					timeout: 10000,
				};
				try {
					await page.waitForLoadState("domcontentloaded", postInteractionWait);
				} catch (postWaitError) {
					logger.debug("[camoufox:post-interaction] wait timed out", {
						error: String(postWaitError),
					});
				}
			}

			const dismissSelectors = browserOptions?.dismissSelectors;
			const hasDismissSelectorsList = !!dismissSelectors;
			const hasDismissSelectorsItems =
				hasDismissSelectorsList && dismissSelectors.length > 0;
			const hasDismissSelectors =
				hasDismissSelectorsList && hasDismissSelectorsItems;
			if (hasDismissSelectors) {
				try {
					await page.evaluate((selectors) => {
						for (const selector of selectors) {
							const elements = document.querySelectorAll(selector);
							const elementList = Array.from(elements);
							for (const element of elementList) {
								element.remove();
							}
						}
						document.body.classList.remove("modal-open");
						document.body.style.overflow = "auto";
					}, dismissSelectors);
				} catch (dismissError) {
					logger.warn("[camoufox:dismiss] error evaluating dismiss selectors", {
						error: String(dismissError),
					});
				}
				await page.waitForTimeout(1000);
			}

			const rawHtml = await page.content();
			let html = rawHtml;
			try {
				const serializedShadowHtml = await page.evaluate(() => {
					const rootElement = document.documentElement;
					const isMissingRoot = !rootElement;
					if (isMissingRoot) {
						return "";
					}

					const nodeStack: Array<Element | ShadowRoot> = [rootElement];
					const collectedShadowRoots: ShadowRoot[] = [];

					while (nodeStack.length > 0) {
						const currentNode = nodeStack.pop();
						const isMissingNode = !currentNode;
						if (isMissingNode) {
							continue;
						}

						const isElementNode = currentNode instanceof Element;
						if (isElementNode) {
							const elementShadowRoot = currentNode.shadowRoot;
							const hasElementShadowRoot = !!elementShadowRoot;
							if (hasElementShadowRoot) {
								collectedShadowRoots.push(elementShadowRoot);
								nodeStack.push(elementShadowRoot);
							}
						}

						const childElements = currentNode.children;
						const childCount = childElements.length;
						for (let childIndex = 0; childIndex < childCount; childIndex += 1) {
							const childElement = childElements[childIndex];
							const hasChildElement = !!childElement;
							if (hasChildElement) {
								nodeStack.push(childElement);
							}
						}
					}

					const hasCollectedShadowRoots = collectedShadowRoots.length > 0;
					const isMissingShadowRoots = !hasCollectedShadowRoots;
					if (isMissingShadowRoots) {
						return "";
					}

					const hasGetHtmlMethod = typeof rootElement.getHTML === "function";
					const isMissingGetHtmlMethod = !hasGetHtmlMethod;
					if (isMissingGetHtmlMethod) {
						return "";
					}

					const getHtmlOptions = {
						serializableShadowRoots: true,
						shadowRoots: collectedShadowRoots,
					};
					const serializedInnerHtml = rootElement.getHTML(getHtmlOptions);
					const isEmptySerializedHtml = serializedInnerHtml.length === 0;
					if (isEmptySerializedHtml) {
						return "";
					}

					const wrappedDocumentHtml = `<!DOCTYPE html><html>${serializedInnerHtml}</html>`;
					return wrappedDocumentHtml;
				});

				const hasSerializedShadowHtml = serializedShadowHtml.length > 0;
				const isShadowHtmlLonger = serializedShadowHtml.length > rawHtml.length;
				const isShadowHtmlUsable =
					hasSerializedShadowHtml && isShadowHtmlLonger;
				if (isShadowHtmlUsable) {
					html = serializedShadowHtml;
				}
			} catch (shadowSerializeError) {
				const shadowErrorText = String(shadowSerializeError);
				logger.debug(
					"[camoufox:shadow-dom] failed to serialize open shadow roots",
					{
						error: shadowErrorText,
					},
				);
			}
			let endRawTitle = "";
			try {
				endRawTitle = await page.title();
			} catch (endTitleError) {
				logger.debug("[camoufox:end-title] failed to get title", {
					error: String(endTitleError),
				});
			}
			const endTitle = endRawTitle.trim();
			let actualUserAgent = "";
			try {
				actualUserAgent = await page.evaluate(() => navigator.userAgent);
			} catch (userAgentError) {
				const userAgentErrorText = String(userAgentError);
				logger.debug(
					"[camoufox:user-agent] failed to read navigator.userAgent",
					{
						error: userAgentErrorText,
					},
				);
			}

			let actualAcceptLanguage = "";
			try {
				actualAcceptLanguage = await page.evaluate(() => {
					const navigatorLanguages = navigator.languages;
					const isArrayLanguages = Array.isArray(navigatorLanguages);
					const hasLanguages =
						isArrayLanguages && navigatorLanguages.length > 0;
					if (hasLanguages) {
						const joinedLanguages = navigatorLanguages.join(",");
						return joinedLanguages;
					}
					const primaryLanguage = navigator.language || "";
					return primaryLanguage;
				});
			} catch (acceptLanguageError) {
				const acceptLanguageErrorText = String(acceptLanguageError);
				logger.debug(
					"[camoufox:accept-language] failed to read navigator.languages",
					{
						error: acceptLanguageErrorText,
					},
				);
			}

			const finalUrl = page.url();
			const scopedCookieUrls = [finalUrl, cleanTargetUrl];
			let rawCookies = await context.cookies(scopedCookieUrls);
			const isEmptyScopedCookies = rawCookies.length === 0;
			if (isEmptyScopedCookies) {
				const allContextCookies = await context.cookies();
				const finalRootHostname = extractRootHostname(finalUrl);
				const targetRootHostname = extractRootHostname(cleanTargetUrl);
				rawCookies = allContextCookies.filter((cookie) => {
					const isFinalHostMatch = isCookieMatchingHost(
						cookie.domain,
						finalRootHostname,
					);
					const isTargetHostMatch = isCookieMatchingHost(
						cookie.domain,
						targetRootHostname,
					);
					const isHostMatch = isFinalHostMatch || isTargetHostMatch;
					return isHostMatch;
				});
			}
			const seenCookieKeys = new Set<string>();
			const cookieItems: TCookieItem[] = [];
			for (const cookie of rawCookies) {
				const dedupeKey = `${cookie.name}|${cookie.domain}|${cookie.path}`;
				const isSeenCookie = seenCookieKeys.has(dedupeKey);
				const isNewCookie = !isSeenCookie;
				if (isNewCookie) {
					seenCookieKeys.add(dedupeKey);
					cookieItems.push({
						name: cookie.name,
						value: cookie.value,
						domain: cookie.domain,
						path: cookie.path,
						expires: cookie.expires,
						httpOnly: cookie.httpOnly,
						secure: cookie.secure,
					});
				}
			}

			let finalHtml = html;
			const hasValidEndTitle = endTitle.length > 0;
			if (hasValidEndTitle) {
				const titleRegex = /<title[^>]*>([\s\S]*?)<\/title>/i;
				const titleMatch = html.match(titleRegex);
				const matchedTitle = titleMatch?.[1];
				const isMatchedTitleString = typeof matchedTitle === "string";
				if (isMatchedTitleString) {
					const innerTitle = matchedTitle.trim();
					const isEmptyInner =
						innerTitle.length === 0 || innerTitle === "&nbsp;";
					if (isEmptyInner) {
						finalHtml = html.replace(titleRegex, `<title>${endTitle}</title>`);
					}
				} else {
					finalHtml = `<title>${endTitle}</title>\n${html}`;
				}
			}

			const hasActualUserAgent = actualUserAgent.length > 0;
			const resolvedUserAgent = hasActualUserAgent
				? actualUserAgent
				: undefined;
			const hasActualAcceptLanguage = actualAcceptLanguage.length > 0;
			const resolvedAcceptLanguage = hasActualAcceptLanguage
				? actualAcceptLanguage
				: undefined;

			return {
				url: finalUrl,
				status: latestStatusCode,
				html: finalHtml,
				cookies: cookieItems,
				userAgent: resolvedUserAgent,
				acceptLanguage: resolvedAcceptLanguage,
			};
		} finally {
			const contextToClose = activeContext;
			const hasActiveContext = !!contextToClose;
			if (hasActiveContext) {
				try {
					await contextToClose.close();
				} catch (contextCloseError: unknown) {
					const errorMessage =
						contextCloseError instanceof Error
							? contextCloseError.message
							: String(contextCloseError);
					logger.debug("[camoufox:context:close-error]", {
						error: errorMessage,
					});
				}
			}
			await browserPool.release(browser);
		}
	};

	return {
		fetchPage: fetchPage,
		close: browserPool.closeAll,
	};
};

export const launchCamoufox = async (options?: {
	headless?: boolean;
	executablePath?: string;
}) => {
	const customPath = options?.executablePath;
	let resolvedPath = resolveDefaultCamoufoxPath();
	const isCustomPathString = typeof customPath === "string";
	if (isCustomPathString) {
		resolvedPath = customPath;
	}
	const isHeadless = options?.headless ?? true;
	const configBuildOptions = {
		executablePath: resolvedPath,
		headless: isHeadless,
	};
	const launchConfig = await buildCamoufoxLaunchConfig(configBuildOptions);
	const browser = await firefox.launch(launchConfig);
	return browser;
};
