import { describe, expect, it } from "vitest";
import { classifyPage } from "./classify-page.ts";
import { CHALLENGE_VENDOR, PAGE_CLASSIFICATION } from "./constants.ts";

const VALID_MARKDOWN = "A".repeat(250);

describe("classifyPage", () => {
	it("returns SUCCESS for HTTP 200 with substantial clean markdown", () => {
		const result = classifyPage({
			status: 200,
			finalUrl: "https://example.com/roles/backend-engineer",
			vendor: CHALLENGE_VENDOR.NONE,
			pageTitle: "Backend Engineer - Acme",
			markdown: VALID_MARKDOWN,
		});

		expect(result.status).toBe(PAGE_CLASSIFICATION.SUCCESS);
	});

	it("returns BLOCKED for active challenge vendor, HTTP 403/429/999, or soft-block title", () => {
		expect(
			classifyPage({
				status: 403,
				finalUrl: "https://example.com/role",
				vendor: CHALLENGE_VENDOR.CLOUDFLARE,
				pageTitle: "Just a moment...",
				markdown: "",
			}).status,
		).toBe(PAGE_CLASSIFICATION.BLOCKED);

		expect(
			classifyPage({
				status: 429,
				finalUrl: "https://example.com/role",
				vendor: CHALLENGE_VENDOR.NONE,
				pageTitle: "Rate Limited",
				markdown: VALID_MARKDOWN,
			}).status,
		).toBe(PAGE_CLASSIFICATION.BLOCKED);

		expect(
			classifyPage({
				status: 200,
				finalUrl: "https://www.cv-library.co.uk/job/123",
				vendor: CHALLENGE_VENDOR.NONE,
				pageTitle: "CV-Library.co.uk - Blocked",
				markdown: "Access denied by security rules.",
			}).status,
		).toBe(PAGE_CLASSIFICATION.BLOCKED);
	});

	it("returns AUTH_REQUIRED for HTTP 401, login redirect, or short login wall", () => {
		expect(
			classifyPage({
				status: 401,
				finalUrl: "https://example.com/role",
				vendor: CHALLENGE_VENDOR.NONE,
				pageTitle: "Unauthorized",
				markdown: "",
			}).status,
		).toBe(PAGE_CLASSIFICATION.AUTH_REQUIRED);

		expect(
			classifyPage({
				status: 200,
				finalUrl: "https://www.linkedin.com/authwall?trk=abc",
				vendor: CHALLENGE_VENDOR.NONE,
				pageTitle: "LinkedIn",
				markdown: VALID_MARKDOWN,
			}).status,
		).toBe(PAGE_CLASSIFICATION.AUTH_REQUIRED);
	});

	it("returns NOT_FOUND for HTTP 404/410 or short not-found page", () => {
		expect(
			classifyPage({
				status: 404,
				finalUrl: "https://example.com/missing",
				vendor: CHALLENGE_VENDOR.NONE,
				pageTitle: "Not Found",
				markdown: "",
			}).status,
		).toBe(PAGE_CLASSIFICATION.NOT_FOUND);

		expect(
			classifyPage({
				status: 200,
				finalUrl: "https://example.com/expired",
				vendor: CHALLENGE_VENDOR.NONE,
				pageTitle: "Page Not Found",
				markdown: "This listing is no longer available.",
			}).status,
		).toBe(PAGE_CLASSIFICATION.NOT_FOUND);
	});

	it("returns EMPTY_CONTENT when HTTP 200 markdown is below minimum threshold", () => {
		expect(
			classifyPage({
				status: 200,
				finalUrl: "https://example.com/spa",
				vendor: CHALLENGE_VENDOR.NONE,
				pageTitle: "Loading...",
				markdown: "Loading",
			}).status,
		).toBe(PAGE_CLASSIFICATION.EMPTY_CONTENT);
	});
});
