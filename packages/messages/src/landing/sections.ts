export type TLandingEntry = {
	readonly title: string;
	readonly body: string;
};

export type TLandingStackGroup = {
	readonly title: string;
	readonly items: readonly string[];
};

export const LANDING_FEATURES: readonly TLandingEntry[] = [
	{
		title: "AI CV parsing",
		body: "Extract skills, work history, education, and measurable achievements from your base CV into a structured profile.",
	},
	{
		title: "Serper job discovery",
		body: "Query live job boards and employer career pages by role, location, and seniority with deduplicated results.",
	},
	{
		title: "Role-tailored CV generation",
		body: "Align bullet points and highlight matching experience against each job description without inventing facts.",
	},
	{
		title: "Outreach email drafting",
		body: "Generate concise cover notes and follow-up emails matched to the target role and company context.",
	},
	{
		title: "Template-driven PDF export",
		body: "Render crisp, ATS-readable CVs using reusable templates ready for immediate submission.",
	},
	{
		title: "Application pipeline tracking",
		body: "Track saved, applied, interviewing, and offer stages with full history and linked CV snapshots.",
	},
];

export const LANDING_STACK: readonly TLandingStackGroup[] = [
	{
		title: "Discovery",
		items: ["Serper Search", "Role Filters", "Deduplication", "Match Scoring"],
	},
	{
		title: "Tailoring",
		items: ["AI CV Parser", "Prompt Guards", "Email Drafter", "PDF Renderer"],
	},
	{
		title: "Workspace",
		items: ["SolidJS 2", "TanStack Router", "TanStack Query", "oRPC"],
	},
	{
		title: "Platform",
		items: ["Hono", "Drizzle ORM", "PostgreSQL", "RabbitMQ"],
	},
];

export const LANDING_STEPS: readonly TLandingEntry[] = [
	{
		title: "Parse your base CV",
		body: "Upload or paste your existing resume to build a clean, structured career profile in seconds.",
	},
	{
		title: "Discover matching roles",
		body: "Run targeted Serper job searches and shortlist openings aligned with your target titles and stack.",
	},
	{
		title: "Tailor, export, and track",
		body: "Generate a role-tailored CV PDF and outreach email, then track every application through to offer.",
	},
];

export const LANDING_FAQ: readonly TLandingEntry[] = [
	{
		title: "How does AI CV parsing work?",
		body: "Your uploaded CV is parsed into structured sections for roles, skills, and metrics so every tailored version starts from verified experience.",
	},
	{
		title: "Where do job listings come from?",
		body: "Job discovery uses Serper search queries across live listings and employer career pages, normalizing titles, companies, and source links.",
	},
	{
		title: "Can I customize the PDF CV layout?",
		body: "Yes. Select from built-in CV templates or preview tailored sections before exporting the final PDF document.",
	},
	{
		title: "How are applications tracked?",
		body: "Each generated application records the target role, tailored CV snapshot, outreach email draft, and current pipeline status.",
	},
];
