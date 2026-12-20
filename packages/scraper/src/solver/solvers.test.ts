import { LOGGER_LEVEL, loggerCreate } from "@app/logger";
import { describe, expect, it } from "vitest";
import {
	adaptLogger,
	type IBrowserClient,
	type ICache,
	type TCookieItem,
} from "../domain/index.ts";
import {
	buildChallengeService,
	createChallengeDetector,
} from "./build-challenge-service.ts";
import { DEFAULT_CHALLENGE_DEFINITIONS } from "./definitions.ts";

const createMemoryCache = (): ICache => {
	const store = new Map<string, Record<string, string>>();
	return {
		get: async (key: string) => store.get(key) ?? null,
		set: async (
			key: string,
			cookies: Record<string, string> | TCookieItem[],
		) => {
			const record: Record<string, string> = {};
			const isArray = Array.isArray(cookies);
			if (isArray) {
				for (const item of cookies) {
					record[item.name] = item.value;
				}
			} else {
				Object.assign(record, cookies);
			}
			store.set(key, record);
		},
		delete: async (key: string) => {
			store.delete(key);
		},
		isSessionFresh: async (key: string) => store.has(key),
	};
};

describe("createChallengeDetector", () => {
	it("registers 20 vendor definitions excluding shopee and tokopedia", () => {
		const vendors = DEFAULT_CHALLENGE_DEFINITIONS.map(
			(definition) => definition.vendor,
		);
		expect(vendors).toHaveLength(20);
		expect(vendors).not.toContain("shopee");
		expect(vendors).not.toContain("tokopedia");
	});

	it("detects major anti-bot vendors and returns none for clean 200 HTML", () => {
		const detector = createChallengeDetector();

		expect(
			detector.detect(
				403,
				'<html><title>Just a moment...</title><body><div class="cf-browser-verification"></div></body></html>',
			),
		).toBe("cloudflare");
		expect(
			detector.detect(
				403,
				'<html><body><div class="cf-turnstile"></div></body></html>',
			),
		).toBe("turnstile");
		expect(
			detector.detect(
				403,
				'<html><body><div id="px-captcha"></div></body></html>',
			),
		).toBe("perimeterx");
		expect(
			detector.detect(
				403,
				'<html><body><script src="https://geo.captcha-delivery.com/captcha.js"></script></body></html>',
			),
		).toBe("datadome");
		expect(
			detector.detect(
				403,
				"<html><body><div id='amzn-captcha-verify-button'>awswaf</div></body></html>",
			),
		).toBe("awswaf");
		expect(
			detector.detect(999, "<html><body>Request denied</body></html>"),
		).toBe("generic");
		expect(
			detector.detect(
				200,
				"<html><head><title>Job Posting</title></head><body><h1>Backend Engineer</h1></body></html>",
			),
		).toBe("none");
	});
});

describe("buildChallengeService", () => {
	it("solves challenges in browser-only mode without transport", async () => {
		const mockBrowser: IBrowserClient = {
			fetchPage: async (targetUrl: string) => ({
				url: targetUrl,
				status: 200,
				html: "<html><head><title>Role</title></head><body><main>Unblocked Job Content</main></body></html>",
				cookies: [{ name: "cf_clearance", value: "cleared-123" }],
			}),
		};
		const service = buildChallengeService({
			browser: mockBrowser,
			cache: createMemoryCache(),
			logger: adaptLogger(
				loggerCreate({
					service: "scraper-test",
					env: "production",
					level: LOGGER_LEVEL.FATAL,
				}),
			),
		});

		const solver = service.solvers.get("cloudflare");
		const outcome = await solver.solve("https://example.com/careers/1");
		expect(outcome.cleared).toBe(true);
		expect(outcome.unblockedHtml).toContain("Unblocked Job Content");
		expect(outcome.cookies).toEqual([
			{ name: "cf_clearance", value: "cleared-123" },
		]);
	});
});
