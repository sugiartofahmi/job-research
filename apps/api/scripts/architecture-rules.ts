export const LAYER = {
	DOMAIN: "domain",
	APPLICATION: "application",
	INFRASTRUCTURE: "infrastructure",
	PRESENTATION: "presentation",
	JOBS: "jobs",
	SCHEDULERS: "schedulers",
} as const;

export type TLayer = (typeof LAYER)[keyof typeof LAYER];

export const LAYER_MAY_IMPORT: Readonly<Record<TLayer, readonly TLayer[]>> = {
	[LAYER.DOMAIN]: [LAYER.DOMAIN],
	[LAYER.APPLICATION]: [LAYER.DOMAIN, LAYER.APPLICATION],
	[LAYER.INFRASTRUCTURE]: [LAYER.DOMAIN, LAYER.INFRASTRUCTURE],
	[LAYER.PRESENTATION]: [LAYER.DOMAIN, LAYER.APPLICATION, LAYER.PRESENTATION],
	[LAYER.JOBS]: [LAYER.DOMAIN, LAYER.APPLICATION, LAYER.JOBS],
	[LAYER.SCHEDULERS]: [LAYER.DOMAIN, LAYER.APPLICATION, LAYER.SCHEDULERS],
};

export const MODULE = {
	ACTIVITY: "activity",
	APPLICATION: "application",
	AUTH: "auth",
	CREDIT: "credit",
	CV_TEMPLATE: "cv-template",
	HEALTH: "health",
	JOB_SEARCH: "job-search",
	PERMISSION: "permission",
	PROFILE: "profile",
	ROLE: "role",
	USER: "user",
} as const;

export type TModule = (typeof MODULE)[keyof typeof MODULE];

export const MODULE_MAY_IMPORT: Readonly<Record<TModule, readonly TModule[]>> =
	{
		[MODULE.ACTIVITY]: [],
		[MODULE.APPLICATION]: [
			MODULE.CREDIT,
			MODULE.CV_TEMPLATE,
			MODULE.PROFILE,
			MODULE.JOB_SEARCH,
		],
		[MODULE.AUTH]: [MODULE.ACTIVITY, MODULE.CREDIT, MODULE.ROLE],
		[MODULE.CREDIT]: [],
		[MODULE.CV_TEMPLATE]: [],
		[MODULE.HEALTH]: [],
		[MODULE.JOB_SEARCH]: [MODULE.CREDIT],
		[MODULE.PERMISSION]: [],
		[MODULE.PROFILE]: [MODULE.CREDIT, MODULE.CV_TEMPLATE],
		[MODULE.ROLE]: [],
		[MODULE.USER]: [MODULE.AUTH, MODULE.ROLE],
	};

export const AREA = {
	SHARED: "shared",
	PLATFORM: "platform",
	BOOTSTRAP: "bootstrap",
	SCRIPTS: "scripts",
	WORKER: "worker",
} as const;

export type TArea = (typeof AREA)[keyof typeof AREA];

export const ENTRYPOINT: readonly string[] = [
	"main.ts",
	"worker/run.ts",
	"worker/job-handler.ts",
];

export const COMPOSITION_ROOT: readonly string[] = [
	"bootstrap/compose.ts",
	"bootstrap/router.ts",
];

export const MODULE_SURFACE = "index.ts";
