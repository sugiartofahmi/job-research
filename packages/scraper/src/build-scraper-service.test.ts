import type { TCacheClient } from "@app/cache";
import { describe, expect, it, vi } from "vitest";
import { buildScraperService } from "./build-scraper-service.ts";
import { PAGE_CLASSIFICATION } from "./constants.ts";
import type { IBrowserClient } from "./domain/index.ts";

const createMockCacheClient = (): {
	client: TCacheClient;
	store: Map<string, string>;
} => {
	const store = new Map<string, string>();
	const client: TCacheClient = {
		ping: vi.fn(async () => "PONG"),
		get: vi.fn(async (key: string) => store.get(key) ?? null),
		setex: vi.fn(async (key: string, _seconds: number, value: string) => {
			store.set(key, value);
			return "OK";
		}),
		setIfAbsent: vi.fn(async (key: string, _seconds: number, value: string) => {
			const hasKey = store.has(key);
			if (hasKey) {
				return false;
			}
			store.set(key, value);
			return true;
		}),
		del: vi.fn(async (key: string) => {
			const existed = store.delete(key);
			return existed ? 1 : 0;
		}),
		incr: vi.fn(async () => 1),
		expire: vi.fn(async () => 1),
	};
	return { client, store };
};

const SUBSTANTIAL_DESCRIPTION =
	"Build scalable TypeScript and PostgreSQL services across distributed engineering teams with automated integration testing, production observability, queue-based workers, and clean hexagonal architecture practices across multiple regions.";

describe("buildScraperService", () => {
	it("fetches clean HTML, classifies as SUCCESS, caches cookies, and returns normalized Markdown", async () => {
		const { client, store } = createMockCacheClient();
		const mockBrowser: IBrowserClient = {
			fetchPage: vi.fn(async (targetUrl: string) => ({
				url: targetUrl,
				status: 200,
				html: `<html><head><title>Backend Engineer</title></head><body><main><h1>Backend Engineer</h1><p>${SUBSTANTIAL_DESCRIPTION}</p><p>Apply at jobs@example.com</p><a href="mailto:jobs@example.com">Email</a></main></body></html>`,
				cookies: [{ name: "session_id", value: "abc" }],
			})),
			close: vi.fn(async () => {}),
		};

		const scraper = buildScraperService({
			cacheClient: client,
			browserClient: mockBrowser,
		});

		const result = await scraper.scrapePage("https://example.com/jobs/1");

		expect(result.status).toBe(200);
		expect(result.vendor).toBe("none");
		expect(result.classification.status).toBe(PAGE_CLASSIFICATION.SUCCESS);
		expect(result.normalized.pageTitle).toBe("Backend Engineer");
		expect(result.normalized.markdown).toContain("Backend Engineer");
		expect(result.normalized.mailtoLinks).toEqual(["jobs@example.com"]);
		expect(store.get("scraper:session:example.com")).toBe(
			JSON.stringify({ session_id: "abc" }),
		);

		await scraper.close();
		expect(mockBrowser.close).toHaveBeenCalledTimes(1);
	});

	it("dispatches solver when initial browser snapshot hits a challenge", async () => {
		const { client } = createMockCacheClient();
		const fetchPageMock = vi
			.fn<IBrowserClient["fetchPage"]>()
			.mockResolvedValueOnce({
				url: "https://protected.example.com/role",
				status: 403,
				html: '<html><title>Just a moment...</title><body><div class="cf-browser-verification"></div></body></html>',
				cookies: [],
			})
			.mockResolvedValueOnce({
				url: "https://protected.example.com/role",
				status: 200,
				html: `<html><head><title>Senior Engineer</title></head><body><main><h1>Senior Engineer</h1><p>${SUBSTANTIAL_DESCRIPTION}</p></main></body></html>`,
				cookies: [{ name: "cf_clearance", value: "ok-token" }],
			});

		const scraper = buildScraperService({
			cacheClient: client,
			browserClient: { fetchPage: fetchPageMock },
		});

		const result = await scraper.scrapePage(
			"https://protected.example.com/role",
		);

		expect(result.status).toBe(200);
		expect(result.vendor).toBe("none");
		expect(result.classification.status).toBe(PAGE_CLASSIFICATION.SUCCESS);
		expect(result.normalized.markdown).toContain("Senior Engineer");
		expect(fetchPageMock).toHaveBeenCalledTimes(2);
	});

	it("classifies unsolved challenge as BLOCKED without caching cookies", async () => {
		const { client, store } = createMockCacheClient();
		const fetchPageMock = vi
			.fn<IBrowserClient["fetchPage"]>()
			.mockResolvedValue({
				url: "https://blocked.example.com/role",
				status: 403,
				html: '<html><title>Just a moment...</title><body><div class="cf-browser-verification"></div></body></html>',
				cookies: [{ name: "bad_cookie", value: "0" }],
			});

		const scraper = buildScraperService({
			cacheClient: client,
			browserClient: { fetchPage: fetchPageMock },
		});

		const result = await scraper.scrapePage("https://blocked.example.com/role");

		expect(result.classification.status).toBe(PAGE_CLASSIFICATION.BLOCKED);
		expect(store.size).toBe(0);
	});
});
