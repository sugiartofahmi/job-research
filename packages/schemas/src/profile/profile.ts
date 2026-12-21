import { z } from "zod";

export const PROFILE_LINK_TYPE = {
	GITHUB: "github",
	LINKEDIN: "linkedin",
	PORTFOLIO: "portfolio",
	OTHER: "other",
} as const;

export type TProfileLinkType =
	(typeof PROFILE_LINK_TYPE)[keyof typeof PROFILE_LINK_TYPE];

export const EMPLOYMENT_TYPE = {
	FULL_TIME: "Full-time",
	CONTRACT: "Contract",
	FREELANCE: "Freelance",
	INTERNSHIP: "Internship",
	PART_TIME: "Part-time",
} as const;

export type TEmploymentType =
	(typeof EMPLOYMENT_TYPE)[keyof typeof EMPLOYMENT_TYPE];

export const profileLinkSchema = z.object({
	type: z.enum([
		PROFILE_LINK_TYPE.GITHUB,
		PROFILE_LINK_TYPE.LINKEDIN,
		PROFILE_LINK_TYPE.PORTFOLIO,
		PROFILE_LINK_TYPE.OTHER,
	]),
	label: z.string().trim().min(1),
	url: z.string().trim().min(1),
});

export type TProfileLink = z.infer<typeof profileLinkSchema>;

export const profileSkillGroupSchema = z.object({
	category: z.string().trim().min(1),
	items: z.array(z.string().trim().min(1)),
});

export type TProfileSkillGroup = z.infer<typeof profileSkillGroupSchema>;

export const profileExperienceSchema = z.object({
	company: z.string().trim().min(1),
	role: z.string().trim().min(1),
	employmentType: z.enum([
		EMPLOYMENT_TYPE.FULL_TIME,
		EMPLOYMENT_TYPE.CONTRACT,
		EMPLOYMENT_TYPE.FREELANCE,
		EMPLOYMENT_TYPE.INTERNSHIP,
		EMPLOYMENT_TYPE.PART_TIME,
	]),
	location: z.string().trim(),
	startDate: z.string().trim().min(1),
	endDate: z.string().trim().nullable(),
	isCurrent: z.boolean(),
	bullets: z.array(z.string().trim().min(1)),
});

export type TProfileExperience = z.infer<typeof profileExperienceSchema>;

export const profileProjectSchema = z.object({
	name: z.string().trim().min(1),
	url: z.string().trim().optional(),
	description: z.string().trim(),
	techStack: z.array(z.string().trim().min(1)),
	bullets: z.array(z.string().trim().min(1)),
});

export type TProfileProject = z.infer<typeof profileProjectSchema>;

export const profileEducationSchema = z.object({
	institution: z.string().trim().min(1),
	degree: z.string().trim().min(1),
	field: z.string().trim(),
	location: z.string().trim(),
	startDate: z.string().trim().min(1),
	endDate: z.string().trim().nullable(),
	gpa: z.string().trim().optional(),
	notes: z.string().trim().optional(),
});

export type TProfileEducation = z.infer<typeof profileEducationSchema>;

export const profileAwardSchema = z.object({
	title: z.string().trim().min(1),
	issuer: z.string().trim(),
	date: z.string().trim(),
	description: z.string().trim().optional(),
});

export type TProfileAward = z.infer<typeof profileAwardSchema>;

export const profileCertificationSchema = z.object({
	name: z.string().trim().min(1),
	issuer: z.string().trim(),
	date: z.string().trim(),
	url: z.string().trim().optional(),
});

export type TProfileCertification = z.infer<typeof profileCertificationSchema>;

export const cvContentSchema = z.object({
	fullName: z.string().trim().min(1),
	headline: z.string().trim(),
	email: z.string().trim(),
	phone: z.string().trim(),
	location: z.string().trim(),
	links: z.array(profileLinkSchema),
	summary: z.string().trim(),
	skills: z.array(profileSkillGroupSchema),
	experiences: z.array(profileExperienceSchema),
	projects: z.array(profileProjectSchema),
	education: z.array(profileEducationSchema),
	awards: z.array(profileAwardSchema),
	certifications: z.array(profileCertificationSchema),
});

export type TCvContent = z.infer<typeof cvContentSchema>;

export const userProfileSchema = z.object({
	id: z.uuid(),
	userId: z.string().min(1),
	fullName: z.string().nullable(),
	headline: z.string().nullable(),
	summary: z.string().nullable(),
	location: z.string().nullable(),
	phone: z.string().nullable(),
	email: z.string().nullable(),
	linkedinUrl: z.string().nullable(),
	portfolioUrl: z.string().nullable(),
	cvContent: cvContentSchema,
	rawCvFileKey: z.string().nullable(),
	defaultCvTemplateId: z.uuid().nullable(),
	createdAt: z.iso.datetime(),
	updatedAt: z.iso.datetime(),
});
export type TUserProfile = z.infer<typeof userProfileSchema>;

export const profileUpdateInputSchema = z.object({
	fullName: z.string().trim().max(200).nullable().optional(),
	headline: z.string().trim().max(250).nullable().optional(),
	summary: z.string().trim().max(4000).nullable().optional(),
	location: z.string().trim().max(200).nullable().optional(),
	phone: z.string().trim().max(60).nullable().optional(),
	email: z.email().nullable().optional(),
	linkedinUrl: z.url().nullable().optional(),
	portfolioUrl: z.url().nullable().optional(),
	cvContent: cvContentSchema.optional(),
	defaultCvTemplateId: z.uuid().nullable().optional(),
});
export type TProfileUpdateInput = z.infer<typeof profileUpdateInputSchema>;

export const profileParseCvInputSchema = z.object({
	pdfBase64: z.string().min(1),
	fileName: z.string().trim().min(1).max(255).optional(),
});
export type TProfileParseCvInput = z.infer<typeof profileParseCvInputSchema>;
