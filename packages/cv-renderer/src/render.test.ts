import {
	CV_TEMPLATE_KEY,
	EMPLOYMENT_TYPE,
	PROFILE_LINK_TYPE,
	type TCvContent,
} from "@app/schemas";
import { describe, expect, it } from "vitest";
import { renderCvTex } from "./templates/registry.ts";

export const SAMPLE_FULL_CV: TCvContent = {
	fullName: "Mohammad Nurfahmi Sugiarto",
	headline: "Software Engineer",
	email: "sugiartofahmi@gmail.com",
	phone: "+62 851-8313-8743",
	location: "Bandung, Indonesia",
	links: [
		{
			type: PROFILE_LINK_TYPE.GITHUB,
			label: "github.com/sugiartofahmi",
			url: "https://github.com/sugiartofahmi",
		},
		{
			type: PROFILE_LINK_TYPE.LINKEDIN,
			label: "linkedin.com/in/mohammad-nurfahmi-sugiarto",
			url: "https://www.linkedin.com/in/mohammad-nurfahmi-sugiarto",
		},
	],
	summary:
		"Software Engineer with 3 years of experience building production web applications.\n\nFocused on writing clean code, keeping systems reliable without over-engineering, and solving real performance issues.",
	skills: [
		{ category: "Languages", items: ["TypeScript", "C#", "Go"] },
		{
			category: "Frameworks",
			items: [".NET", "NestJS", "Express", "Hono", "React"],
		},
		{
			category: "Databases",
			items: ["PostgreSQL", "SQL Server", "MySQL", "MongoDB", "Redis"],
		},
	],
	experiences: [
		{
			company: "Socialcrab",
			role: "Software Engineer",
			employmentType: EMPLOYMENT_TYPE.CONTRACT,
			location: "Malang, Indonesia",
			startDate: "Oct 2026",
			endDate: null,
			isCurrent: true,
			bullets: [
				"Improved data collection & processing performance by 80% (from 1 hour to 5 minutes).",
				"Improved AI-powered sentiment and profile analysis features.",
			],
		},
		{
			company: "DOT Indonesia",
			role: "Backend Engineer",
			employmentType: EMPLOYMENT_TYPE.FULL_TIME,
			location: "Malang, Indonesia",
			startDate: "Jul 2024",
			endDate: "Oct 2026",
			isCurrent: false,
			bullets: [
				"Reduced slow database queries from 10s to 2s through query optimization & Redis caching.",
			],
		},
	],
	projects: [],
	education: [
		{
			institution: "Universitas Islam Nusantara",
			degree: "Bachelor of Engineering (S.T.)",
			field: "Informatics Engineering",
			location: "Bandung, Indonesia",
			startDate: "Sep 2020",
			endDate: "Sep 2024",
			gpa: "3.73/4.00",
		},
	],
	awards: [
		{
			title: "Rookie of the Year",
			issuer: "DOT Indonesia",
			date: "2025",
		},
	],
	certifications: [],
};

describe("renderCvTex", () => {
	it("renders deterministic LaTeX output with escaped special characters", () => {
		const firstRender = renderCvTex(
			CV_TEMPLATE_KEY.GENERAL_ATS,
			SAMPLE_FULL_CV,
		);
		const secondRender = renderCvTex(
			CV_TEMPLATE_KEY.GENERAL_ATS,
			SAMPLE_FULL_CV,
		);

		expect(firstRender).toBe(secondRender);
		expect(firstRender).toContain("Mohammad Nurfahmi Sugiarto");
		expect(firstRender).toContain("C\\#");
		expect(firstRender).toContain("80\\%");
		expect(firstRender).toContain("Software Engineer (Contract)");
		expect(firstRender).toContain("Oct 2026 - Present");
		expect(firstRender).toContain("GPA: 3.73/4.00");
		expect(firstRender).toContain("\\section*{Honors \\& Awards}");
		expect(firstRender).not.toContain("\\section*{Projects}");
		expect(firstRender).not.toContain("\\section*{Certifications}");
	});

	it("omits empty sections cleanly for minimal profiles", () => {
		const minimal: TCvContent = {
			fullName: "Jane Doe",
			headline: "",
			email: "jane@example.com",
			phone: "",
			location: "",
			links: [],
			summary: "",
			skills: [],
			experiences: [],
			projects: [],
			education: [],
			awards: [],
			certifications: [],
		};

		const rendered = renderCvTex(CV_TEMPLATE_KEY.GENERAL_ATS, minimal);

		expect(rendered).toContain("Jane Doe");
		expect(rendered).not.toContain("\\section*{Summary}");
		expect(rendered).not.toContain("\\section*{Experience}");
		expect(rendered).not.toContain("\\section*{Technical Skills}");
		expect(rendered).not.toContain("\\section*{Education}");
	});
});
