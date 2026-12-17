export const CV_TEMPLATE_KEY = {
	GENERAL_ATS: "general-ats",
} as const;

export type TCvTemplateKey =
	(typeof CV_TEMPLATE_KEY)[keyof typeof CV_TEMPLATE_KEY];
