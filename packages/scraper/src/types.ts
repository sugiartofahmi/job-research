import type { TPageClassificationStatus } from "./constants.ts";

export type TScraperCookie = {
	name: string;
	value: string;
	domain?: string;
	path?: string;
	expiresAt?: number;
};

export type TScraperSessionEntry = {
	host: string;
	cookies: readonly TScraperCookie[];
	userAgent: string;
	headers?: Readonly<Record<string, string>>;
	updatedAt: string;
};

export type TScraperSessionCache = {
	getSession: (host: string) => Promise<TScraperSessionEntry | null>;
	setSession: (
		host: string,
		entry: TScraperSessionEntry,
		ttlSeconds?: number,
	) => Promise<void>;
	deleteSession: (host: string) => Promise<void>;
};

export type TNormalizedPage = {
	pageTitle: string;
	markdown: string;
	mailtoLinks: readonly string[];
	jsonLdItems: readonly Record<string, unknown>[];
};

export type TPageClassification = {
	status: TPageClassificationStatus;
	reason: string;
};
