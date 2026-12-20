import type { TLogger } from "@app/logger";

export type TChallengeVendor =
	| "cloudflare"
	| "turnstile"
	| "perimeterx"
	| "datadome"
	| "akamai"
	| "kasada"
	| "awswaf"
	| "imperva"
	| "shape"
	| "geetest"
	| "arkose"
	| "bdturing"
	| "signalsciences"
	| "radware"
	| "sucuri"
	| "f5asm"
	| "tencent"
	| "alibaba"
	| "captcha"
	| "generic"
	| "none";

export type TTransportProfile = "firefox" | "chrome" | "safari" | "edge";

export type TTransportProfileSpec = {
	userAgent: string;
	fallbackProfile?: TTransportProfile;
};

export const TRANSPORT_PROFILE_SPECS: Record<
	TTransportProfile,
	TTransportProfileSpec
> = {
	firefox: {
		userAgent:
			"Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:158.0) Gecko/20100101 Firefox/158.0",
		fallbackProfile: "chrome",
	},
	chrome: {
		userAgent:
			"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36",
		fallbackProfile: "firefox",
	},
	edge: {
		userAgent:
			"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0.0.0 Safari/537.36 Edg/135.0.0.0",
		fallbackProfile: "chrome",
	},
	safari: {
		userAgent:
			"Mozilla/5.0 (Macintosh; Intel Mac OS X 14_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15",
		fallbackProfile: "chrome",
	},
};

export type TScrapeStage =
	| "browser"
	| "solver"
	| "solver-chained"
	| "solver-captcha";

export const CACHED_USER_AGENT_KEY = "__scraper_ua";
export const CACHED_TRANSPORT_PROFILE_KEY = "__scraper_profile";
export const CACHED_ACCEPT_LANGUAGE_KEY = "__scraper_accept_lang";

export type TScrapeResponseMeta = {
	finalUrl: string;
	stage: TScrapeStage;
	elapsedMs: number;
	fromCache: boolean;
	vendor: TChallengeVendor;
	userAgent?: string;
	acceptLanguage?: string;
	transportProfile?: TTransportProfile;
};

export type THostPacingConfig = {
	maxConcurrencyPerHost?: number;
	minIntervalMs?: number;
	jitterMs?: number;
};

export type TScrapeOptions = {
	timeoutMs?: number;
	headers?: Record<string, string>;
	params?: Record<string, string | number>;
	proxy?: string;
	localAddress?: string | null;
	cookies?: Record<string, string>;
	headless?: boolean;
	transportProfile?: TTransportProfile;
	userAgent?: string;
	referer?: string;
	fingerprint?: TFingerprintProfile;
	signal?: AbortSignal;
	skipInitialProbe?: boolean;
};

export const DEFAULT_USER_AGENTS: Record<TTransportProfile, string> = {
	firefox: TRANSPORT_PROFILE_SPECS.firefox.userAgent,
	chrome: TRANSPORT_PROFILE_SPECS.chrome.userAgent,
	edge: TRANSPORT_PROFILE_SPECS.edge.userAgent,
	safari: TRANSPORT_PROFILE_SPECS.safari.userAgent,
};

export const resolveUserAgent = (options?: TScrapeOptions): string => {
	const explicitUserAgent = options?.userAgent;
	const isExplicitString = typeof explicitUserAgent === "string";
	const isExplicitNonEmpty =
		isExplicitString && explicitUserAgent.trim().length > 0;
	const hasExplicitUserAgent = isExplicitString && isExplicitNonEmpty;
	if (hasExplicitUserAgent) {
		return explicitUserAgent.trim();
	}

	const headers = options?.headers;
	const hasHeaders = !!headers;
	if (hasHeaders) {
		const headerEntries = Object.entries(headers);
		for (const [headerName, headerValue] of headerEntries) {
			const lowerHeaderName = headerName.toLowerCase();
			const isUserAgentHeader = lowerHeaderName === "user-agent";
			const isNonEmptyHeaderValue = headerValue.trim().length > 0;
			const hasHeaderUserAgent = isUserAgentHeader && isNonEmptyHeaderValue;
			if (hasHeaderUserAgent) {
				return headerValue.trim();
			}
		}
	}

	const fingerprintUserAgent = options?.fingerprint?.userAgent;
	const isFingerprintString = typeof fingerprintUserAgent === "string";
	const isFingerprintNonEmpty =
		isFingerprintString && fingerprintUserAgent.trim().length > 0;
	const hasFingerprintUserAgent = isFingerprintString && isFingerprintNonEmpty;
	if (hasFingerprintUserAgent) {
		return fingerprintUserAgent.trim();
	}

	const profile = options?.transportProfile ?? "firefox";
	const defaultUserAgent = DEFAULT_USER_AGENTS[profile];
	return defaultUserAgent;
};

export type TCamoufoxFeatureOptions = {
	humanize?:
		| boolean
		| number
		| { maxTime?: number; minTime?: number; showCursor?: boolean };
	blockImages?: boolean;
	blockWebRTC?: boolean;
	blockWebGL?: boolean;
	disableCoop?: boolean;
	enableCache?: boolean;
	memorySaver?: boolean;
	allowMainWorld?: boolean;
	disableWorldIsolation?: boolean;
	customFontsOnly?: boolean;
	fonts?: string[];
	locale?: string | string[];
	timezoneId?: string;
	geolocation?: {
		latitude: number;
		longitude: number;
		accuracy?: number;
	};
	geoip?: boolean | string;
	webrtc?: {
		ipv4?: string;
		ipv6?: string;
		localIpv4?: string;
		localIpv6?: string;
	};
	audioSpoofing?:
		| boolean
		| {
				seed?: number;
				sampleRate?: number;
				outputLatency?: number;
				maxChannelCount?: number;
		  };
	canvasSpoofing?:
		| boolean
		| {
				seed?: number;
				aaOffset?: number;
				aaCapOffset?: boolean;
		  };
	battery?: {
		charging?: boolean;
		chargingTime?: number;
		dischargingTime?: number;
		level?: number;
	};
	mediaDevices?: {
		enabled?: boolean;
		micros?: number;
		webcams?: number;
		speakers?: number;
	};
	speechVoices?: {
		enabled?: boolean;
		fakeCompletion?: boolean;
	};
	pdfViewerEnabled?: boolean;
	webglVendor?: string;
	webglRenderer?: string;
	windowHistoryLength?: number;
	addons?: string[];
	excludeAddons?: string[];
	mediaSpoofCodecs?: boolean;
	allowAddonNewtab?: boolean;
	disableTheming?: boolean;
	virtualDisplay?: boolean | string;
	showCursor?: boolean;
	certificates?: string[];
	disableIPv6?: boolean;
	dnsOverHttpsUri?: string | false;
	firefoxUserPrefs?: Record<string, string | number | boolean>;
};

export type TBrowserOptions = {
	headless?: boolean;
	timeoutMs?: number;
	proxy?: string;
	referer?: string;
	cookies?: Record<string, string>;
	fingerprint?: TFingerprintProfile;
	initScript?: string;
	preNavigationUrl?: string;
	dismissSelectors?: string[];
	interactionHandler?: (page: unknown) => Promise<void>;
	camoufox?: TCamoufoxFeatureOptions;
	humanize?: boolean | number;
	blockImages?: boolean;
	blockHeavyAssets?: boolean;
	blockWebRTC?: boolean;
	blockWebGL?: boolean;
	fingerprintSeed?: string;
	locale?: string;
	timezoneId?: string;
};

export type TFingerprintProfile = {
	os: "windows" | "macos" | "linux";
	userAgent: string;
	viewport: {
		width: number;
		height: number;
	};
	deviceScaleFactor: number;
	hardwareConcurrency: number;
	deviceMemory: number;
	locale: string;
	timezoneId: string;
	webglVendor: string;
	webglRenderer: string;
};

export interface IFingerprintRotator {
	next(): TFingerprintProfile;
}

export type TRetryPolicy = {
	maxAttempts: number;
	initialDelayMs: number;
	maxDelayMs: number;
};

export type TCookieItem = {
	name: string;
	value: string;
	domain?: string;
	path?: string;
	expires?: number;
	httpOnly?: boolean;
	secure?: boolean;
};

export type TScrapeResponse = {
	status: number;
	body: string;
	headers: Record<string, string>;
	cookies: Record<string, string>;
	meta?: TScrapeResponseMeta;
};

export type TPageSnapshot = {
	url: string;
	status: number;
	html: string;
	cookies: TCookieItem[];
	userAgent?: string;
	acceptLanguage?: string;
};

export type TSolverOutcome = {
	unblockedHtml: string;
	cookies: TCookieItem[];
	cleared: boolean;
	userAgent?: string;
	acceptLanguage?: string;
};

export interface ITransportClient {
	fetch(url: string, options?: TScrapeOptions): Promise<TScrapeResponse>;
	close?(): Promise<void>;
}

export interface IBrowserClient {
	fetchPage(url: string, options?: TBrowserOptions): Promise<TPageSnapshot>;
	close?(): Promise<void>;
}

export interface IChallengeDetector {
	detect(
		statusCode: number,
		html: string,
		headers?: Record<string, string>,
	): TChallengeVendor;
}

export interface IChallengeSolver {
	readonly vendor: TChallengeVendor;
	detects(statusCode: number, html: string): boolean;
	solve(url: string, options?: TScrapeOptions): Promise<TSolverOutcome>;
}

export interface ISolverRegistry {
	get(vendor: TChallengeVendor): IChallengeSolver;
	register(solver: IChallengeSolver): void;
}

export type TSolverDependencies = {
	browser: IBrowserClient;
	transport?: ITransportClient;
	cache: ICache;
	logger: ILogger;
	aiProvider?: ILlmProvider;
};

export type TDetectionContext = {
	statusCode: number;
	html: string;
	normalizedHeaders: Record<string, string>;
	isInterstitialSize: boolean;
};

export type TChallengeDefinition = {
	readonly vendor: TChallengeVendor;
	readonly priority: number;
	readonly activePriority?: number;
	detectBlocked?: (context: TDetectionContext) => boolean;
	detectActive?: (context: TDetectionContext) => boolean;
	createSolver: (dependencies: TSolverDependencies) => IChallengeSolver;
};

export type TLogLevel = "debug" | "info" | "warn" | "error";

export interface ILogger {
	debug(message: string, context?: Record<string, unknown>): void;
	info(message: string, context?: Record<string, unknown>): void;
	warn(message: string, context?: Record<string, unknown>): void;
	error(
		message: string,
		error?: unknown,
		context?: Record<string, unknown>,
	): void;
	child(context: Record<string, unknown>): ILogger;
}

export const adaptLogger = (logger: TLogger): ILogger => ({
	debug: (message: string, context?: Record<string, unknown>) => {
		logger.debug(context ?? {}, message);
	},
	info: (message: string, context?: Record<string, unknown>) => {
		logger.info(context ?? {}, message);
	},
	warn: (message: string, context?: Record<string, unknown>) => {
		logger.warn(context ?? {}, message);
	},
	error: (
		message: string,
		error?: unknown,
		context?: Record<string, unknown>,
	) => {
		logger.error({ ...context, err: error }, message);
	},
	child: (context: Record<string, unknown>) =>
		adaptLogger(logger.child(context)),
});

export interface ICache {
	get(key: string): Promise<Record<string, string> | null>;
	set(
		key: string,
		cookies: Record<string, string> | TCookieItem[],
		ttlSeconds?: number,
	): Promise<void>;
	delete(key: string): Promise<void>;
	isSessionFresh(key: string, bufferSeconds?: number): Promise<boolean>;
	close?(): Promise<void>;
}

export const computeShortestCookieTtl = (
	cookies: TCookieItem[],
	fallbackTtlSeconds = 1800,
): { shortestName: string; shortestTtlSeconds: number } => {
	let shortestTtl = fallbackTtlSeconds;
	let shortestName = "default";
	const nowMs = Date.now();
	const nowSeconds = Math.floor(nowMs / 1000);

	for (const item of cookies) {
		const expires = item.expires;
		const isNumberExpires = typeof expires === "number";
		const isPositiveExpires = isNumberExpires && expires > 0;
		const hasValidExpires = isNumberExpires && isPositiveExpires;
		if (hasValidExpires) {
			const expiresSeconds =
				expires > 10000000000
					? Math.floor(expires / 1000)
					: Math.floor(expires);
			const remainingSeconds = expiresSeconds - nowSeconds;
			const isValidPositiveTtl = remainingSeconds > 0;
			const isShorterTtl = remainingSeconds < shortestTtl;
			const isNewShortestTtl = isValidPositiveTtl && isShorterTtl;
			if (isNewShortestTtl) {
				shortestTtl = remainingSeconds;
				shortestName = item.name;
			}
		}
	}

	return {
		shortestName: shortestName,
		shortestTtlSeconds: shortestTtl,
	};
};

export type TLlmProviderType = "gemini" | "openai" | "anthropic" | "custom";

export type TLlmMessageRole = "system" | "user" | "assistant";

export type TLlmMessagePart = {
	text?: string;
	inlineData?: {
		mimeType: string;
		data: string;
	};
};

export type TLlmMessage = {
	role: TLlmMessageRole;
	content: string;
	parts?: TLlmMessagePart[];
};

export type TLlmGenerateOptions = {
	temperature?: number;
	maxTokens?: number;
	systemInstruction?: string;
	jsonSchema?: Record<string, unknown>;
	stopSequences?: string[];
};

export type TLlmTokenUsage = {
	promptTokens: number;
	completionTokens: number;
	totalTokens: number;
};

export type TLlmGenerateResult = {
	text: string;
	json?: unknown;
	model: string;
	usage?: TLlmTokenUsage;
};

export interface ILlmProvider {
	readonly providerType: TLlmProviderType;
	generateText(
		prompt: string | TLlmMessage[],
		options?: TLlmGenerateOptions,
	): Promise<TLlmGenerateResult>;
	generateJson<T = unknown>(
		prompt: string | TLlmMessage[],
		options?: TLlmGenerateOptions,
	): Promise<T>;
}

export const matchAnyPattern = (
	patterns: RegExp[],
	content: string,
): boolean => {
	for (const pattern of patterns) {
		const isMatched = pattern.test(content);
		if (isMatched) {
			return true;
		}
	}
	return false;
};

export * from "./captcha-grid.ts";
