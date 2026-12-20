import { describe, expect, it } from "vitest";
import { SERPER_ERROR_CODE } from "./constants.ts";
import { SerperError } from "./errors.ts";
import {
	extractDomainFromUrl,
	normalizeUrl,
	tryNormalizeUrl,
} from "./url-normalizer.ts";

describe("normalizeUrl", () => {
	it("lowercases host, strips tracking params and hash, sorts query params, and trims trailing slash", () => {
		const normalized = normalizeUrl(
			"https://WWW.Example.com/articles/view/12345/?utm_source=google&b=2&a=1&trk=public_feed#details",
		);

		expect(normalized).toBe(
			"https://www.example.com/articles/view/12345?a=1&b=2",
		);
	});

	it("throws INVALID_URL for empty, malformed, or non-http URLs", () => {
		expect(() => normalizeUrl("   ")).toThrowError(SerperError);
		expect(() => normalizeUrl("not-a-url")).toThrowError(SerperError);
		expect(() => normalizeUrl("javascript:alert(1)")).toThrowError(
			expect.objectContaining({
				code: SERPER_ERROR_CODE.INVALID_URL,
			}),
		);
	});
});

describe("tryNormalizeUrl", () => {
	it("returns null for invalid URLs and normalized result for valid URLs", () => {
		expect(tryNormalizeUrl("")).toBeNull();
		expect(tryNormalizeUrl("not-a-url")).toBeNull();
		expect(tryNormalizeUrl("javascript:alert(1)")).toBeNull();
		expect(
			tryNormalizeUrl("https://www.Example.com/docs/1/?utm_source=test"),
		).toEqual({
			url: "https://www.example.com/docs/1",
			domain: "example.com",
		});
	});
});

describe("extractDomainFromUrl", () => {
	it("extracts lowercase domain without www prefix", () => {
		expect(extractDomainFromUrl("https://www.Example.com/docs/1")).toBe(
			"example.com",
		);
		expect(extractDomainFromUrl("https://docs.acme.dev/guide")).toBe(
			"docs.acme.dev",
		);
	});
});
