import { describe, expect, it } from "vitest";
import { escapeLatex, sanitizeUrl } from "./escape.ts";

describe("escapeLatex", () => {
	it("escapes all ten LaTeX special characters without double-escaping", () => {
		const raw = "\\{} $ & # _ % ~ ^";
		const escaped = escapeLatex(raw);

		expect(escaped).toBe(
			"\\textbackslash{}\\{\\} \\$ \\& \\# \\_ \\% \\textasciitilde{} \\textasciicircum{}",
		);
	});

	it("neutralizes LaTeX injection payloads", () => {
		const payload = "\\input{/etc/passwd} \\write18{id}";
		const escaped = escapeLatex(payload);

		expect(escaped).toBe(
			"\\textbackslash{}input\\{/etc/passwd\\} \\textbackslash{}write18\\{id\\}",
		);
	});

	it("strips ASCII control characters while preserving newlines and tabs", () => {
		const raw = "Hello\u0000World\u0007\nNext\tLine";
		expect(escapeLatex(raw)).toBe("HelloWorld\nNext\tLine");
	});
});

describe("sanitizeUrl", () => {
	it("accepts valid https URLs and auto-prepends https when scheme is missing", () => {
		expect(sanitizeUrl("https://github.com/sugiartofahmi")).toBe(
			"https://github.com/sugiartofahmi",
		);
		expect(sanitizeUrl("github.com/sugiartofahmi")).toBe(
			"https://github.com/sugiartofahmi",
		);
	});

	it("rejects dangerous protocols and empty strings", () => {
		expect(sanitizeUrl("javascript:alert(1)")).toBeNull();
		expect(sanitizeUrl("file:///etc/passwd")).toBeNull();
		expect(sanitizeUrl("data:text/html,<h1>x</h1>")).toBeNull();
		expect(sanitizeUrl("   ")).toBeNull();
	});

	it("escapes LaTeX-sensitive characters inside valid URLs", () => {
		expect(sanitizeUrl("https://example.com/a%20b#sec")).toBe(
			"https://example.com/a\\%20b\\#sec",
		);
	});
});
