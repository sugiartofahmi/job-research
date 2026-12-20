import { describe, expect, it } from "vitest";
import { SCRAPER_ERROR_CODE } from "./constants.ts";
import { ScraperError } from "./errors.ts";
import { createHostPacer } from "./host-pacer.ts";

describe("createHostPacer", () => {
	it("serializes concurrent acquisitions for the same host when maxConcurrencyPerHost is 1", async () => {
		const pacer = createHostPacer({ maxConcurrencyPerHost: 1 });
		const events: string[] = [];

		const firstRelease = await pacer.acquire("example.com");
		events.push("first-acquired");

		const secondPromise = pacer.acquire("example.com").then((release) => {
			events.push("second-acquired");
			release();
		});

		await Promise.resolve();
		expect(events).toEqual(["first-acquired"]);

		firstRelease();
		await secondPromise;
		expect(events).toEqual(["first-acquired", "second-acquired"]);
	});

	it("throws ScraperError with ABORTED code when AbortSignal is aborted", async () => {
		const pacer = createHostPacer({ maxConcurrencyPerHost: 1 });
		const controller = new AbortController();
		controller.abort();

		await expect(
			pacer.acquire("example.com", controller.signal),
		).rejects.toMatchObject({
			name: ScraperError.name,
			code: SCRAPER_ERROR_CODE.ABORTED,
		});
	});
});
