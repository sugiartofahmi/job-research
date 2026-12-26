import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { buildAiProvider } from "./build-ai-provider.ts";
import {
	AI_ERROR_CODE,
	AI_PROVIDER_TYPE,
	GEMINI_API_KEY_HEADER,
	MIME_TYPE,
} from "./constants.ts";
import { AiError } from "./errors.ts";
import { createGeminiProvider } from "./gemini-provider.ts";

const sampleSchema = z.object({
	title: z.string(),
	count: z.number().int(),
});

const jsonResponse = (body: unknown, status = 200): Response =>
	new Response(JSON.stringify(body), {
		status,
		headers: { "Content-Type": MIME_TYPE.JSON },
	});

describe("createGeminiProvider", () => {
	it("throws MISSING_API_KEY when apiKey is empty", () => {
		expect(() => createGeminiProvider({ apiKey: "   " })).toThrowError(AiError);
		try {
			createGeminiProvider({ apiKey: "" });
		} catch (error) {
			expect((error as AiError).code).toBe(AI_ERROR_CODE.MISSING_API_KEY);
		}
	});

	it("parses structured JSON output and usage metadata", async () => {
		const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
			jsonResponse({
				candidates: [
					{
						content: {
							parts: [{ text: '```json\n{"title":"Backend","count":3}\n```' }],
						},
					},
				],
				usageMetadata: {
					promptTokenCount: 100,
					candidatesTokenCount: 25,
					totalTokenCount: 125,
				},
			}),
		);

		const provider = createGeminiProvider({
			apiKey: "test-key",
			fetchFn: fetchMock,
		});

		const result = await provider.generateStructured({
			schema: sampleSchema,
			systemPrompt: "sys",
			userPrompt: "usr",
		});

		expect(provider.providerType).toBe(AI_PROVIDER_TYPE.GEMINI);
		expect(result.data).toEqual({ title: "Backend", count: 3 });
		expect(result.usage).toEqual({
			promptTokens: 100,
			outputTokens: 25,
			totalTokens: 125,
		});

		const [calledUrl, init] = fetchMock.mock.calls[0] ?? [];
		expect(calledUrl).toContain("gemini-3.5-flash-lite:generateContent");
		const headers = (init?.headers ?? {}) as Record<string, string>;
		expect(headers[GEMINI_API_KEY_HEADER]).toBe("test-key");
	});

	it("includes base64 inline_data when a PDF document is attached", async () => {
		const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
			jsonResponse({
				candidates: [
					{ content: { parts: [{ text: '{"title":"CV","count":1}' }] } },
				],
			}),
		);

		const provider = createGeminiProvider({
			apiKey: "test-key",
			fetchFn: fetchMock,
		});

		const pdfBytes = Buffer.from("%PDF-1.4 sample");
		await provider.generateStructured({
			schema: sampleSchema,
			systemPrompt: "sys",
			userPrompt: "parse",
			document: { data: pdfBytes, mimeType: MIME_TYPE.PDF },
		});

		const [, init] = fetchMock.mock.calls[0] ?? [];
		const sentBody = JSON.parse(String(init?.body)) as {
			contents: Array<{ parts: Array<Record<string, unknown>> }>;
		};
		const secondPart = sentBody.contents[0]?.parts[1];
		expect(secondPart).toEqual({
			inline_data: {
				mime_type: MIME_TYPE.PDF,
				data: pdfBytes.toString("base64"),
			},
		});
	});

	it("rotates to the second API key immediately on HTTP 429", async () => {
		const fetchMock = vi
			.fn<typeof fetch>()
			.mockResolvedValueOnce(new Response("rate limit", { status: 429 }))
			.mockResolvedValueOnce(
				jsonResponse({
					candidates: [
						{ content: { parts: [{ text: '{"title":"Rotated","count":2}' }] } },
					],
				}),
			);

		const provider = createGeminiProvider({
			apiKey: "key-one, key-two",
			fetchFn: fetchMock,
		});

		const result = await provider.generateStructured({
			schema: sampleSchema,
			systemPrompt: "sys",
			userPrompt: "usr",
		});

		expect(result.data).toEqual({ title: "Rotated", count: 2 });
		expect(fetchMock).toHaveBeenCalledTimes(2);
		const [, firstInit] = fetchMock.mock.calls[0] ?? [];
		const [, secondInit] = fetchMock.mock.calls[1] ?? [];
		const firstHeaders = (firstInit?.headers ?? {}) as Record<string, string>;
		const secondHeaders = (secondInit?.headers ?? {}) as Record<string, string>;
		expect(firstHeaders[GEMINI_API_KEY_HEADER]).toBe("key-one");
		expect(secondHeaders[GEMINI_API_KEY_HEADER]).toBe("key-two");
	});

	it("falls back to gemini-3.8-flash when primary model returns HTTP 503", async () => {
		const fetchMock = vi
			.fn<typeof fetch>()
			.mockResolvedValueOnce(new Response("unavailable", { status: 503 }))
			.mockResolvedValueOnce(new Response("unavailable", { status: 503 }))
			.mockResolvedValueOnce(
				jsonResponse({
					candidates: [
						{
							content: { parts: [{ text: '{"title":"Fallback","count":4}' }] },
						},
					],
				}),
			);

		const provider = createGeminiProvider({
			apiKeys: ["key-one"],
			fetchFn: fetchMock,
		});

		const result = await provider.generateStructured({
			schema: sampleSchema,
			systemPrompt: "sys",
			userPrompt: "usr",
		});

		expect(result.data).toEqual({ title: "Fallback", count: 4 });
		expect(fetchMock).toHaveBeenCalledTimes(3);
		const [firstUrl] = fetchMock.mock.calls[0] ?? [];
		const [secondUrl] = fetchMock.mock.calls[1] ?? [];
		const [thirdUrl] = fetchMock.mock.calls[2] ?? [];
		expect(firstUrl).toContain("gemini-3.5-flash-lite:generateContent");
		expect(secondUrl).toContain("gemini-3.5-flash-lite:generateContent");
		expect(thirdUrl).toContain("gemini-3.8-flash:generateContent");
	});

	it("maps HTTP 429 to RATE_LIMITED", async () => {
		const fetchMock = vi
			.fn<typeof fetch>()
			.mockResolvedValue(new Response("rate limit", { status: 429 }));

		const provider = createGeminiProvider({
			apiKey: "test-key",
			fetchFn: fetchMock,
		});

		await expect(
			provider.generateStructured({
				schema: sampleSchema,
				systemPrompt: "sys",
				userPrompt: "usr",
			}),
		).rejects.toMatchObject({
			name: AiError.name,
			code: AI_ERROR_CODE.RATE_LIMITED,
			statusCode: 429,
		});
	});

	it("maps invalid JSON text to INVALID_RESPONSE", async () => {
		const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
			jsonResponse({
				candidates: [{ content: { parts: [{ text: "not-json" }] } }],
			}),
		);

		const provider = createGeminiProvider({
			apiKey: "test-key",
			fetchFn: fetchMock,
		});

		await expect(
			provider.generateStructured({
				schema: sampleSchema,
				systemPrompt: "sys",
				userPrompt: "usr",
			}),
		).rejects.toMatchObject({
			name: AiError.name,
			code: AI_ERROR_CODE.INVALID_RESPONSE,
		});
	});

	it("maps Zod schema mismatch to SCHEMA_VALIDATION_FAILED", async () => {
		const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
			jsonResponse({
				candidates: [
					{ content: { parts: [{ text: '{"title":"Ok","count":"bad"}' }] } },
				],
			}),
		);

		const provider = createGeminiProvider({
			apiKey: "test-key",
			fetchFn: fetchMock,
		});

		await expect(
			provider.generateStructured({
				schema: sampleSchema,
				systemPrompt: "sys",
				userPrompt: "usr",
			}),
		).rejects.toMatchObject({
			name: AiError.name,
			code: AI_ERROR_CODE.SCHEMA_VALIDATION_FAILED,
		});
	});
});

describe("buildAiProvider", () => {
	it("returns unconfigured provider when no config is passed", async () => {
		const provider = buildAiProvider();
		await expect(
			provider.generateStructured({
				schema: sampleSchema,
				systemPrompt: "sys",
				userPrompt: "usr",
			}),
		).rejects.toMatchObject({
			name: AiError.name,
			code: AI_ERROR_CODE.NOT_CONFIGURED,
		});
	});
});
