import {
	EMPLOYMENT_TYPE,
	PROFILE_LINK_TYPE,
	type TCvContent,
	type TEmploymentType,
	type TProfileAward,
	type TProfileCertification,
	type TProfileEducation,
	type TProfileExperience,
	type TProfileLink,
	type TProfileProject,
	type TProfileSkillGroup,
	type TProfileUpdateInput,
	type TUserProfile,
} from "@app/schemas";

export type TSkillGroupFormItem = {
	category: string;
	itemsText: string;
};

export type TExperienceFormItem = {
	company: string;
	role: string;
	employmentType: TEmploymentType;
	location: string;
	startDate: string;
	endDate: string;
	isCurrent: boolean;
	bulletsText: string;
};

export type TProjectFormItem = {
	name: string;
	url: string;
	description: string;
	techStackText: string;
	bulletsText: string;
};

export type TEducationFormItem = {
	institution: string;
	degree: string;
	field: string;
	location: string;
	startDate: string;
	endDate: string;
	gpa: string;
	notes: string;
};

export type TAwardFormItem = {
	title: string;
	issuer: string;
	date: string;
	description: string;
};

export type TCertificationFormItem = {
	name: string;
	issuer: string;
	date: string;
	url: string;
};

export type TProfileFormState = {
	fullName: string;
	headline: string;
	email: string;
	phone: string;
	location: string;
	linkedinUrl: string;
	portfolioUrl: string;
	summary: string;
	skills: TSkillGroupFormItem[];
	experiences: TExperienceFormItem[];
	projects: TProjectFormItem[];
	education: TEducationFormItem[];
	awards: TAwardFormItem[];
	certifications: TCertificationFormItem[];
};

const splitCommaList = (text: string): string[] => {
	const rawParts = text.split(",");
	const results: string[] = [];
	for (const part of rawParts) {
		const trimmed = part.trim();
		const hasValue = trimmed.length > 0;
		if (hasValue) {
			results.push(trimmed);
		}
	}
	return results;
};

const splitLineList = (text: string): string[] => {
	const rawLines = text.split("\n");
	const results: string[] = [];
	for (const line of rawLines) {
		const trimmed = line.trim();
		const hasValue = trimmed.length > 0;
		if (hasValue) {
			results.push(trimmed);
		}
	}
	return results;
};

const toOptionalString = (value: string): string | undefined => {
	const trimmed = value.trim();
	const isEmpty = trimmed.length === 0;
	if (isEmpty) {
		return undefined;
	}
	return trimmed;
};

const toNullableString = (value: string): string | null => {
	const trimmed = value.trim();
	const isEmpty = trimmed.length === 0;
	if (isEmpty) {
		return null;
	}
	return trimmed;
};

export const createEmptySkillGroup = (): TSkillGroupFormItem => ({
	category: "",
	itemsText: "",
});

export const createEmptyExperience = (): TExperienceFormItem => ({
	company: "",
	role: "",
	employmentType: EMPLOYMENT_TYPE.FULL_TIME,
	location: "",
	startDate: "",
	endDate: "",
	isCurrent: false,
	bulletsText: "",
});

export const createEmptyProject = (): TProjectFormItem => ({
	name: "",
	url: "",
	description: "",
	techStackText: "",
	bulletsText: "",
});

export const createEmptyEducation = (): TEducationFormItem => ({
	institution: "",
	degree: "",
	field: "",
	location: "",
	startDate: "",
	endDate: "",
	gpa: "",
	notes: "",
});

export const createEmptyAward = (): TAwardFormItem => ({
	title: "",
	issuer: "",
	date: "",
	description: "",
});

export const createEmptyCertification = (): TCertificationFormItem => ({
	name: "",
	issuer: "",
	date: "",
	url: "",
});

const mapSkillToForm = (skill: TProfileSkillGroup): TSkillGroupFormItem => ({
	category: skill.category,
	itemsText: skill.items.join(", "),
});

const mapExperienceToForm = (
	experience: TProfileExperience,
): TExperienceFormItem => ({
	company: experience.company,
	role: experience.role,
	employmentType: experience.employmentType,
	location: experience.location,
	startDate: experience.startDate,
	endDate: experience.endDate ?? "",
	isCurrent: experience.isCurrent,
	bulletsText: experience.bullets.join("\n"),
});

const mapProjectToForm = (project: TProfileProject): TProjectFormItem => ({
	name: project.name,
	url: project.url ?? "",
	description: project.description,
	techStackText: project.techStack.join(", "),
	bulletsText: project.bullets.join("\n"),
});

const mapEducationToForm = (
	education: TProfileEducation,
): TEducationFormItem => ({
	institution: education.institution,
	degree: education.degree,
	field: education.field,
	location: education.location,
	startDate: education.startDate,
	endDate: education.endDate ?? "",
	gpa: education.gpa ?? "",
	notes: education.notes ?? "",
});

const mapAwardToForm = (award: TProfileAward): TAwardFormItem => ({
	title: award.title,
	issuer: award.issuer,
	date: award.date,
	description: award.description ?? "",
});

const mapCertificationToForm = (
	certification: TProfileCertification,
): TCertificationFormItem => ({
	name: certification.name,
	issuer: certification.issuer,
	date: certification.date,
	url: certification.url ?? "",
});

export const profileToFormState = (
	profile: TUserProfile,
): TProfileFormState => {
	const content = profile.cvContent;
	return {
		fullName: profile.fullName ?? content.fullName,
		headline: profile.headline ?? content.headline,
		email: profile.email ?? content.email,
		phone: profile.phone ?? content.phone,
		location: profile.location ?? content.location,
		linkedinUrl: profile.linkedinUrl ?? "",
		portfolioUrl: profile.portfolioUrl ?? "",
		summary: profile.summary ?? content.summary,
		skills: content.skills.map(mapSkillToForm),
		experiences: content.experiences.map(mapExperienceToForm),
		projects: content.projects.map(mapProjectToForm),
		education: content.education.map(mapEducationToForm),
		awards: content.awards.map(mapAwardToForm),
		certifications: content.certifications.map(mapCertificationToForm),
	};
};

const filterPreservedLinks = (
	existingLinks: readonly TProfileLink[],
): TProfileLink[] =>
	existingLinks.filter((link) => {
		const isLinkedin = link.type === PROFILE_LINK_TYPE.LINKEDIN;
		const isPortfolio = link.type === PROFILE_LINK_TYPE.PORTFOLIO;
		return !isLinkedin && !isPortfolio;
	});

const mapFormToSkills = (
	items: readonly TSkillGroupFormItem[],
): TProfileSkillGroup[] =>
	items.map((item) => ({
		category: item.category.trim(),
		items: splitCommaList(item.itemsText),
	}));

const mapFormToExperiences = (
	items: readonly TExperienceFormItem[],
): TProfileExperience[] =>
	items.map((item) => {
		const endDate = item.isCurrent ? null : toNullableString(item.endDate);
		return {
			company: item.company.trim(),
			role: item.role.trim(),
			employmentType: item.employmentType,
			location: item.location.trim(),
			startDate: item.startDate.trim(),
			endDate,
			isCurrent: item.isCurrent,
			bullets: splitLineList(item.bulletsText),
		};
	});

const mapFormToProjects = (
	items: readonly TProjectFormItem[],
): TProfileProject[] =>
	items.map((item) => ({
		name: item.name.trim(),
		url: toOptionalString(item.url),
		description: item.description.trim(),
		techStack: splitCommaList(item.techStackText),
		bullets: splitLineList(item.bulletsText),
	}));

const mapFormToEducation = (
	items: readonly TEducationFormItem[],
): TProfileEducation[] =>
	items.map((item) => ({
		institution: item.institution.trim(),
		degree: item.degree.trim(),
		field: item.field.trim(),
		location: item.location.trim(),
		startDate: item.startDate.trim(),
		endDate: toNullableString(item.endDate),
		gpa: toOptionalString(item.gpa),
		notes: toOptionalString(item.notes),
	}));

const mapFormToAwards = (items: readonly TAwardFormItem[]): TProfileAward[] =>
	items.map((item) => ({
		title: item.title.trim(),
		issuer: item.issuer.trim(),
		date: item.date.trim(),
		description: toOptionalString(item.description),
	}));

const mapFormToCertifications = (
	items: readonly TCertificationFormItem[],
): TProfileCertification[] =>
	items.map((item) => ({
		name: item.name.trim(),
		issuer: item.issuer.trim(),
		date: item.date.trim(),
		url: toOptionalString(item.url),
	}));

export const formStateToUpdateInput = (
	formState: TProfileFormState,
	existingLinks: readonly TProfileLink[],
): TProfileUpdateInput => {
	const fullName = formState.fullName.trim();
	const headline = formState.headline.trim();
	const email = formState.email.trim();
	const phone = formState.phone.trim();
	const location = formState.location.trim();
	const summary = formState.summary.trim();
	const preservedLinks = filterPreservedLinks(existingLinks);
	const linkedinUrl = toNullableString(formState.linkedinUrl);
	const portfolioUrl = toNullableString(formState.portfolioUrl);

	const cvContent: TCvContent = {
		fullName,
		headline,
		email,
		phone,
		location,
		links: preservedLinks,
		summary,
		skills: mapFormToSkills(formState.skills),
		experiences: mapFormToExperiences(formState.experiences),
		projects: mapFormToProjects(formState.projects),
		education: mapFormToEducation(formState.education),
		awards: mapFormToAwards(formState.awards),
		certifications: mapFormToCertifications(formState.certifications),
	};

	return {
		fullName: toNullableString(formState.fullName),
		headline: toNullableString(formState.headline),
		email: toNullableString(formState.email),
		phone: toNullableString(formState.phone),
		location: toNullableString(formState.location),
		linkedinUrl,
		portfolioUrl,
		summary: toNullableString(formState.summary),
		cvContent,
	};
};
