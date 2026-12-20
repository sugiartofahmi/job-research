import type { TCacheClient } from "@app/cache";
import {
	SCRAPER_CACHE_PREFIX,
	SCRAPER_DEFAULT_SESSION_TTL_SECONDS,
} from "./constants.ts";
import {
	computeShortestCookieTtl,
	type ICache,
	type TCookieItem,
} from "./domain/index.ts";
import type { TScraperSessionCache, TScraperSessionEntry } from "./types.ts";

export type TRedisSessionCacheOptions = {
	prefix?: string;
	defaultTtlSeconds?: number;
};

const normalizeHostKey = (prefix: string, host: string): string => {
	const normalizedHost = host.trim().toLowerCase();
	return `${prefix}${normalizedHost}`;
};

export const createRedisSessionCache = (
	cacheClient: TCacheClient,
	options?: TRedisSessionCacheOptions,
): TScraperSessionCache => {
	const prefix = options?.prefix ?? SCRAPER_CACHE_PREFIX;
	const defaultTtlSeconds =
		options?.defaultTtlSeconds ?? SCRAPER_DEFAULT_SESSION_TTL_SECONDS;

	const getSession = async (
		host: string,
	): Promise<TScraperSessionEntry | null> => {
		const cacheKey = normalizeHostKey(prefix, host);
		const rawValue = await cacheClient.get(cacheKey);
		const isMissing = !rawValue;
		if (isMissing) {
			return null;
		}

		try {
			const parsed: unknown = JSON.parse(rawValue);
			const isRecord =
				typeof parsed === "object" && parsed !== null && !Array.isArray(parsed);
			if (!isRecord) {
				return null;
			}
			const parsedRecord = parsed as Record<string, unknown>;
			const hasHost = typeof parsedRecord.host === "string";
			const hasUserAgent = typeof parsedRecord.userAgent === "string";
			const hasUpdatedAt = typeof parsedRecord.updatedAt === "string";
			const hasCookies = Array.isArray(parsedRecord.cookies);
			const isValidShape =
				hasHost && hasUserAgent && hasUpdatedAt && hasCookies;
			if (!isValidShape) {
				return null;
			}
			return {
				host: parsedRecord.host as string,
				cookies: parsedRecord.cookies as TScraperSessionEntry["cookies"],
				userAgent: parsedRecord.userAgent as string,
				updatedAt: parsedRecord.updatedAt as string,
			};
		} catch (parseError) {
			void parseError;
			return null;
		}
	};

	const setSession = async (
		host: string,
		entry: TScraperSessionEntry,
		ttlSeconds?: number,
	): Promise<void> => {
		const cacheKey = normalizeHostKey(prefix, host);
		const resolvedTtl = ttlSeconds ?? defaultTtlSeconds;
		const serialized = JSON.stringify(entry);
		await cacheClient.setex(cacheKey, resolvedTtl, serialized);
	};

	const deleteSession = async (host: string): Promise<void> => {
		const cacheKey = normalizeHostKey(prefix, host);
		await cacheClient.del(cacheKey);
	};

	return {
		getSession,
		setSession,
		deleteSession,
	};
};

export const createRedisScraperCache = (
	cacheClient: TCacheClient,
	options?: TRedisSessionCacheOptions,
): ICache => {
	const prefix = options?.prefix ?? SCRAPER_CACHE_PREFIX;
	const defaultTtlSeconds =
		options?.defaultTtlSeconds ?? SCRAPER_DEFAULT_SESSION_TTL_SECONDS;

	const get = async (key: string): Promise<Record<string, string> | null> => {
		const cacheKey = normalizeHostKey(prefix, key);
		const rawValue = await cacheClient.get(cacheKey);
		const isMissing = !rawValue;
		if (isMissing) {
			return null;
		}

		try {
			const parsed: unknown = JSON.parse(rawValue);
			const isRecord =
				typeof parsed === "object" && parsed !== null && !Array.isArray(parsed);
			if (!isRecord) {
				return null;
			}
			const result: Record<string, string> = {};
			const entries = Object.entries(parsed);
			for (const [cookieName, cookieValue] of entries) {
				const isStringValue = typeof cookieValue === "string";
				if (isStringValue) {
					result[cookieName] = cookieValue;
				}
			}
			return result;
		} catch (parseError) {
			void parseError;
			return null;
		}
	};

	const set = async (
		key: string,
		cookies: Record<string, string> | TCookieItem[],
		ttlSeconds?: number,
	): Promise<void> => {
		const cacheKey = normalizeHostKey(prefix, key);
		const cookieMap: Record<string, string> = {};
		let resolvedTtl = ttlSeconds ?? defaultTtlSeconds;

		const isCookieArray = Array.isArray(cookies);
		if (isCookieArray) {
			for (const item of cookies) {
				cookieMap[item.name] = item.value;
			}
			const isExplicitTtlMissing = ttlSeconds === undefined;
			if (isExplicitTtlMissing) {
				const shortest = computeShortestCookieTtl(cookies, defaultTtlSeconds);
				resolvedTtl = shortest.shortestTtlSeconds;
			}
		} else {
			Object.assign(cookieMap, cookies);
		}

		const serialized = JSON.stringify(cookieMap);
		await cacheClient.setex(cacheKey, resolvedTtl, serialized);
	};

	const remove = async (key: string): Promise<void> => {
		const cacheKey = normalizeHostKey(prefix, key);
		await cacheClient.del(cacheKey);
	};

	const isSessionFresh = async (key: string): Promise<boolean> => {
		const cacheKey = normalizeHostKey(prefix, key);
		const rawValue = await cacheClient.get(cacheKey);
		const isFresh = !!rawValue;
		return isFresh;
	};

	return {
		get,
		set,
		delete: remove,
		isSessionFresh,
	};
};
