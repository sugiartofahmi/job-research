import { cacheClientFake } from "@app/cache/testing";
import { describe, expect, it } from "vitest";
import { createRedisSessionCache } from "./session-cache.ts";
import type { TScraperSessionEntry } from "./types.ts";

describe("createRedisSessionCache", () => {
	it("stores, retrieves, and deletes session entries keyed by lowercase host", async () => {
		const fakeClient = cacheClientFake();
		const sessionCache = createRedisSessionCache(fakeClient);
		const entry: TScraperSessionEntry = {
			host: "linkedin.com",
			cookies: [{ name: "li_at", value: "abc123", domain: ".linkedin.com" }],
			userAgent: "Mozilla/5.0",
			updatedAt: "2026-12-20T00:00:00.000Z",
		};

		await sessionCache.setSession("LinkedIn.COM", entry);

		const loaded = await sessionCache.getSession("linkedin.com");
		expect(loaded).toEqual(entry);

		await sessionCache.deleteSession("LINKEDIN.COM");
		const afterDelete = await sessionCache.getSession("linkedin.com");
		expect(afterDelete).toBeNull();
	});

	it("returns null gracefully when cached JSON is corrupted", async () => {
		const fakeClient = cacheClientFake();
		await fakeClient.setex("scraper:session:indeed.com", 60, "{bad-json");
		const sessionCache = createRedisSessionCache(fakeClient);

		const loaded = await sessionCache.getSession("indeed.com");
		expect(loaded).toBeNull();
	});
});
