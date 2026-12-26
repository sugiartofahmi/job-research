import { describe, expect, it, vi } from "vitest";
import {
	CONTENT_TYPE_HEADER,
	MIME_JSON,
	SERPER_API_KEY_HEADER,
	SERPER_ERROR_CODE,
} from "./constants.ts";
import { SerperError } from "./errors.ts";
import { createSerperClient } from "./serper-client.ts";

const jsonResponse = (body: unknown, status = 200): Response => {
	const serialized = JSON.stringify(body);
	return new Response(serialized, {
		status,
		headers: { [CONTENT_TYPE_HEADER]: MIME_JSON },
	});
};

describe("createSerperClient", () => {
	it("throws MISSING_API_KEY when apiKey is empty", () => {
		expect(() => createSerperClient({ apiKey: "" })).toThrowError(SerperError);
		expect(() => createSerperClient({ apiKey: "   " })).toThrowError(
			expect.objectContaining({
				code: SERPER_ERROR_CODE.MISSING_API_KEY,
			}),
		);
	});

	it("builds query with site/location/dateRange filters, normalizes URLs, and deduplicates results", async () => {
		const responsePayload = jsonResponse({
			organic: [
				{
					position: 1,
					title: "TypeScript Guide - Example",
					link: "https://www.example.com/docs/123/?utm_source=google",
					snippet: "TypeScript & Postgres",
				},
				{
					position: 2,
					title: "TypeScript Guide - Duplicate",
					link: "https://www.example.com/docs/123?utm_medium=cpc",
					snippet: "Duplicate URL",
				},
				{
					position: 3,
					title: "Invalid Link - Skipped",
					link: "javascript:void(0)",
					snippet: "Should be skipped",
				},
				{
					position: 4,
					title: "API Reference - Acme",
					link: "https://www.acme.dev/reference/999/",
					snippet: "Documentation",
				},
			],
		});
		const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(responsePayload);

		const client = createSerperClient({
			apiKey: "serper-secret",
			fetchFn: fetchMock,
		});

		const result = await client.search({
			query: "typescript postgres",
			location: "Indonesia",
			sites: ["acme.dev", "example.com"],
			dateRange: "qdr:w",
			gl: "id",
			hl: "en",
		});

		expect(result.query).toBe(
			"typescript postgres (site:acme.dev OR site:example.com)",
		);
		expect(result.items).toEqual([
			{
				position: 1,
				title: "TypeScript Guide - Example",
				url: "https://www.example.com/docs/123",
				domain: "example.com",
				snippet: "TypeScript & Postgres",
			},
			{
				position: 4,
				title: "API Reference - Acme",
				url: "https://www.acme.dev/reference/999",
				domain: "acme.dev",
				snippet: "Documentation",
			},
		]);

		const [, init] = fetchMock.mock.calls[0] ?? [];
		const headers = (init?.headers ?? {}) as Record<string, string>;
		expect(headers[SERPER_API_KEY_HEADER]).toBe("serper-secret");
		const bodyText = String(init?.body);
		const sentPayload = JSON.parse(bodyText) as Record<string, unknown>;
		expect(sentPayload).toMatchObject({
			q: "typescript postgres (site:acme.dev OR site:example.com)",
			location: "Indonesia",
			tbs: "qdr:w",
			gl: "id",
			hl: "en",
		});
	});

	it("maps HTTP 403 JSON error to UNAUTHORIZED with Serper message", async () => {
		const errorPayload = {
			message: "Unauthorized. Sign up for a free account.",
			statusCode: 403,
		};
		const fetchMock = vi
			.fn<typeof fetch>()
			.mockResolvedValue(jsonResponse(errorPayload, 403));
		const client = createSerperClient({
			apiKey: "serper-secret",
			fetchFn: fetchMock,
		});

		await expect(client.search({ query: "golang" })).rejects.toMatchObject({
			name: SerperError.name,
			code: SERPER_ERROR_CODE.UNAUTHORIZED,
			message: "Unauthorized. Sign up for a free account.",
			statusCode: 403,
		});
	});

	it("maps HTTP 400 JSON error to BAD_REQUEST with Serper message", async () => {
		const errorPayload = {
			message: "Bad request — missing or invalid parameters.",
			statusCode: 400,
		};
		const fetchMock = vi
			.fn<typeof fetch>()
			.mockResolvedValue(jsonResponse(errorPayload, 400));
		const client = createSerperClient({
			apiKey: "serper-secret",
			fetchFn: fetchMock,
		});

		await expect(client.search({ query: "golang" })).rejects.toMatchObject({
			name: SerperError.name,
			code: SERPER_ERROR_CODE.BAD_REQUEST,
			message: "Bad request — missing or invalid parameters.",
			statusCode: 400,
		});
	});

	it("maps HTTP 429 JSON error to RATE_LIMITED with Serper message", async () => {
		const errorPayload = {
			message: "Too many requests — rate limit exceeded.",
			statusCode: 429,
		};
		const fetchMock = vi
			.fn<typeof fetch>()
			.mockResolvedValue(jsonResponse(errorPayload, 429));
		const client = createSerperClient({
			apiKey: "serper-secret",
			fetchFn: fetchMock,
		});

		await expect(client.search({ query: "golang" })).rejects.toMatchObject({
			name: SerperError.name,
			code: SERPER_ERROR_CODE.RATE_LIMITED,
			message: "Too many requests — rate limit exceeded.",
			statusCode: 429,
		});
	});

	it("handles missing organic key and malformed organic entries gracefully", async () => {
		const emptyResponse = jsonResponse({});
		const emptyFetchMock = vi
			.fn<typeof fetch>()
			.mockResolvedValue(emptyResponse);
		const emptyClient = createSerperClient({
			apiKey: "serper-secret",
			fetchFn: emptyFetchMock,
		});

		const emptyResult = await emptyClient.search({ query: "empty" });
		expect(emptyResult.items).toEqual([]);

		const mixedResponse = jsonResponse({
			organic: [
				null,
				"invalid-entry",
				{
					position: "1",
					title: "Valid Item",
					link: "https://example.com/item",
					snippet: null,
				},
			],
		});
		const mixedFetchMock = vi
			.fn<typeof fetch>()
			.mockResolvedValue(mixedResponse);
		const mixedClient = createSerperClient({
			apiKey: "serper-secret",
			fetchFn: mixedFetchMock,
		});

		const mixedResult = await mixedClient.search({ query: "mixed" });
		expect(mixedResult.items).toEqual([
			{
				position: 1,
				title: "Valid Item",
				url: "https://example.com/item",
				domain: "example.com",
				snippet: "",
			},
		]);
	});

	it("throws INVALID_RESPONSE when root JSON is not an object or body is invalid JSON", async () => {
		const invalidJsonFetch = vi
			.fn<typeof fetch>()
			.mockResolvedValue(new Response("not-json", { status: 200 }));
		const invalidJsonClient = createSerperClient({
			apiKey: "serper-secret",
			fetchFn: invalidJsonFetch,
		});

		await expect(
			invalidJsonClient.search({ query: "golang" }),
		).rejects.toMatchObject({
			name: SerperError.name,
			code: SERPER_ERROR_CODE.INVALID_RESPONSE,
			statusCode: 200,
			details: expect.any(String),
		});

		const arrayRootFetch = vi
			.fn<typeof fetch>()
			.mockResolvedValue(jsonResponse(["unexpected-array"], 200));
		const arrayRootClient = createSerperClient({
			apiKey: "serper-secret",
			fetchFn: arrayRootFetch,
		});

		await expect(
			arrayRootClient.search({ query: "golang" }),
		).rejects.toMatchObject({
			name: SerperError.name,
			code: SERPER_ERROR_CODE.INVALID_RESPONSE,
			statusCode: 200,
		});
	});
});
