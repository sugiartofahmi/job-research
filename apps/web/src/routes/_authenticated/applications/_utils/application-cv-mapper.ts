import {
	EMPLOYMENT_TYPE,
	type TCvContent,
	type TEmploymentType,
	type TProfileExperience,
	type TProfileProject,
	type TProfileSkillGroup,
} from "@app/schemas";

export type TCvStudioSkillItem = {
	category: string;
	itemsText: string;
};

export type TCvStudioExperienceItem = {
	company: string;
	role: string;
	employmentType: TEmploymentType;
	location: string;
	startDate: string;
	endDate: string;
	isCurrent: boolean;
	bulletsText: string;
};

export type TCvStudioProjectItem = {
	name: string;
	url: string;
	description: string;
	techStackText: string;
	bulletsText: string;
};

export type TCvStudioFormState = {
	headline: string;
	summary: string;
	skills: TCvStudioSkillItem[];
	experiences: TCvStudioExperienceItem[];
	projects: TCvStudioProjectItem[];
};

const splitCommaList = (raw: string): string[] =>
	raw
		.split(",")
		.map((part) => part.trim())
		.filter((part) => part.length > 0);

const splitLineList = (raw: string): string[] =>
	raw
		.split("\n")
		.map((line) => line.trim())
		.filter((line) => line.length > 0);

export const createEmptyCvSkill = (): TCvStudioSkillItem => ({
	category: "",
	itemsText: "",
});

export const createEmptyCvExperience = (): TCvStudioExperienceItem => ({
	company: "",
	role: "",
	employmentType: EMPLOYMENT_TYPE.FULL_TIME,
	location: "",
	startDate: "",
	endDate: "",
	isCurrent: false,
	bulletsText: "",
});

export const createEmptyCvProject = (): TCvStudioProjectItem => ({
	name: "",
	url: "",
	description: "",
	techStackText: "",
	bulletsText: "",
});

export const cvContentToStudioState = (
	content: TCvContent,
): TCvStudioFormState => ({
	headline: content.headline,
	summary: content.summary,
	skills: content.skills.map((group) => ({
		category: group.category,
		itemsText: group.items.join(", "),
	})),
	experiences: content.experiences.map((experience) => ({
		company: experience.company,
		role: experience.role,
		employmentType: experience.employmentType,
		location: experience.location,
		startDate: experience.startDate,
		endDate: experience.endDate ?? "",
		isCurrent: experience.isCurrent,
		bulletsText: experience.bullets.join("\n"),
	})),
	projects: content.projects.map((project) => ({
		name: project.name,
		url: project.url ?? "",
		description: project.description,
		techStackText: project.techStack.join(", "),
		bulletsText: project.bullets.join("\n"),
	})),
});

export const studioStateToCvContent = (
	state: TCvStudioFormState,
	base: TCvContent,
): TCvContent => {
	const skills: TProfileSkillGroup[] = state.skills.map((group) => ({
		category: group.category.trim(),
		items: splitCommaList(group.itemsText),
	}));

	const experiences: TProfileExperience[] = state.experiences.map(
		(experience) => {
			const trimmedEnd = experience.endDate.trim();
			const hasEndDate = !experience.isCurrent && trimmedEnd.length > 0;
			return {
				company: experience.company.trim(),
				role: experience.role.trim(),
				employmentType: experience.employmentType,
				location: experience.location.trim(),
				startDate: experience.startDate.trim(),
				endDate: hasEndDate ? trimmedEnd : null,
				isCurrent: experience.isCurrent,
				bullets: splitLineList(experience.bulletsText),
			};
		},
	);

	const projects: TProfileProject[] = state.projects.map((project) => {
		const trimmedUrl = project.url.trim();
		const hasUrl = trimmedUrl.length > 0;
		return {
			name: project.name.trim(),
			url: hasUrl ? trimmedUrl : undefined,
			description: project.description.trim(),
			techStack: splitCommaList(project.techStackText),
			bullets: splitLineList(project.bulletsText),
		};
	});

	return {
		...base,
		headline: state.headline.trim(),
		summary: state.summary.trim(),
		skills,
		experiences,
		projects,
	};
};

export const formatSalaryRange = (
	salaryMin: number | null,
	salaryMax: number | null,
	salaryCurrency: string | null,
): string | null => {
	const hasMin = salaryMin !== null;
	const hasMax = salaryMax !== null;
	const isBothMissing = !hasMin && !hasMax;
	if (isBothMissing) {
		return null;
	}
	const formatter = new Intl.NumberFormat("en-US");
	const currencyPrefix = salaryCurrency ? `${salaryCurrency} ` : "";
	const hasBoth = hasMin && hasMax;
	if (hasBoth) {
		const minFormatted = formatter.format(salaryMin);
		const maxFormatted = formatter.format(salaryMax);
		return `${currencyPrefix}${minFormatted} - ${maxFormatted}`;
	}
	if (hasMin) {
		const minFormatted = formatter.format(salaryMin);
		return `${currencyPrefix}${minFormatted}+`;
	}
	const maxValue = salaryMax ?? 0;
	const maxFormatted = formatter.format(maxValue);
	return `${currencyPrefix}Up to ${maxFormatted}`;
};
