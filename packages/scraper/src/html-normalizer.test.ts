import { describe, expect, it } from "vitest";
import { normalizeHtmlToMarkdown } from "./html-normalizer.ts";

const SAMPLE_JOB_HTML = `<!doctype html>
<html>
<head>
	<title>Senior Backend Engineer - Acme Corp</title>
	<style>.hidden { display: none; }</style>
	<script type="application/ld+json">
		{
			"@context": "https://schema.org",
			"@graph": [
				{ "@type": "Organization", "name": "Acme Corp" },
				{
					"@type": "JobPosting",
					"title": "Senior Backend Engineer",
					"employmentType": "FULL_TIME",
					"hiringOrganization": { "name": "Acme Corp" }
				}
			]
		}
	</script>
	<script>window.__TRACK__ = "noise";</script>
</head>
<body>
	<header><nav><a href="/">Home</a><a href="/jobs">Jobs</a></nav></header>
	<main>
		<h1>Senior Backend Engineer</h1>
		<p>Build scalable TypeScript &amp; PostgreSQL APIs for distributed teams across Indonesia and APAC.</p>
		<h2>Requirements</h2>
		<ul>
			<li>3+ years experience with Node.js and PostgreSQL</li>
			<li>Experience with Redis and RabbitMQ</li>
		</ul>
		<p>Send your CV to <a href="mailto:Careers@Acme.test?subject=Apply">careers@acme.test</a> or <a href="mailto:hr@acme.test">HR</a>.</p>
	</main>
	<footer>Copyright 2026 Acme Corp</footer>
</body>
</html>`;

describe("normalizeHtmlToMarkdown", () => {
	it("pre-extracts JSON-LD items and mailto links, strips noise, and outputs clean Markdown", () => {
		const result = normalizeHtmlToMarkdown(SAMPLE_JOB_HTML);

		expect(result.pageTitle).toBe("Senior Backend Engineer - Acme Corp");
		expect(result.jsonLdItems).toContainEqual(
			expect.objectContaining({
				"@type": "JobPosting",
				title: "Senior Backend Engineer",
			}),
		);
		expect(result.mailtoLinks).toEqual(["careers@acme.test", "hr@acme.test"]);
		expect(result.markdown).toContain("# Senior Backend Engineer");
		expect(result.markdown).toContain(
			"-   3+ years experience with Node.js and PostgreSQL",
		);
		expect(result.markdown).not.toContain("window.__TRACK__");
		expect(result.markdown).not.toContain("Copyright 2026");
		expect(result.markdown).not.toContain("display: none");
	});

	it("preserves content inside aria-hidden root containers used by SPA modals", () => {
		const spaHtml = `<!doctype html><html><head><title>SPA Page</title></head><body><div id="root" aria-hidden="true"><h1>Product Engineer</h1><p>Full remote role building distributed systems.</p></div></body></html>`;
		const result = normalizeHtmlToMarkdown(spaHtml);

		expect(result.markdown).toContain("# Product Engineer");
		expect(result.markdown).toContain(
			"Full remote role building distributed systems.",
		);
	});

	it("truncates markdown output to maxChars when specified", () => {
		const result = normalizeHtmlToMarkdown(SAMPLE_JOB_HTML, { maxChars: 60 });
		expect(result.markdown.length).toBeLessThanOrEqual(60);
	});
});
