import {
	PROFILE_LINK_TYPE,
	type TCvContent,
	type TProfileAward,
	type TProfileCertification,
	type TProfileEducation,
	type TProfileExperience,
	type TProfileLink,
	type TProfileLinkType,
	type TProfileProject,
	type TProfileSkillGroup,
} from "@app/schemas";
import { LATEX_ICON, PRESENT_LABEL } from "../constants.ts";
import { escapeLatex, sanitizeUrl } from "../escape.ts";

const LINK_ICON_MAP: Readonly<Record<TProfileLinkType, string>> = {
	[PROFILE_LINK_TYPE.GITHUB]: LATEX_ICON.GITHUB,
	[PROFILE_LINK_TYPE.LINKEDIN]: LATEX_ICON.LINKEDIN,
	[PROFILE_LINK_TYPE.PORTFOLIO]: LATEX_ICON.GLOBE,
	[PROFILE_LINK_TYPE.OTHER]: LATEX_ICON.GLOBE,
};

const joinNonEmpty = (parts: readonly string[], separator: string): string =>
	parts.filter((part) => part.length > 0).join(separator);

const formatDateRange = (
	startDate: string,
	endDate: string | null,
	isCurrent = false,
): string => {
	const escapedStart = escapeLatex(startDate);
	const hasCurrent = isCurrent || endDate === null || endDate.length === 0;
	const endLabel = hasCurrent ? PRESENT_LABEL : escapeLatex(endDate);
	return `${escapedStart} - ${endLabel}`;
};

const renderLinkLine = (link: TProfileLink): string => {
	const icon = LINK_ICON_MAP[link.type] ?? LATEX_ICON.GLOBE;
	const escapedLabel = escapeLatex(link.label);
	const safeUrl = sanitizeUrl(link.url);
	const hasValidUrl = !!safeUrl;
	const content = hasValidUrl
		? `\\href{${safeUrl}}{${escapedLabel}}`
		: escapedLabel;
	return `\\makebox[12pt][c]{${icon}}\\hspace{4pt}${content}`;
};

const renderHeader = (content: TCvContent): string => {
	const contactLines: string[] = [];
	const hasPhone = content.phone.trim().length > 0;
	if (hasPhone) {
		const escapedPhone = escapeLatex(content.phone.trim());
		contactLines.push(
			`\\makebox[12pt][c]{${LATEX_ICON.PHONE}}\\hspace{4pt}${escapedPhone}`,
		);
	}

	const hasEmail = content.email.trim().length > 0;
	if (hasEmail) {
		const trimmedEmail = content.email.trim();
		const escapedEmail = escapeLatex(trimmedEmail);
		contactLines.push(
			`\\makebox[12pt][c]{${LATEX_ICON.MAIL}}\\hspace{4pt}\\href{mailto:${escapedEmail}}{${escapedEmail}}`,
		);
	}

	for (const link of content.links) {
		contactLines.push(renderLinkLine(link));
	}

	const hasLocation = content.location.trim().length > 0;
	if (hasLocation) {
		const escapedLocation = escapeLatex(content.location.trim());
		contactLines.push(
			`\\makebox[12pt][c]{${LATEX_ICON.PIN}}\\hspace{4pt}${escapedLocation}`,
		);
	}

	const escapedName = escapeLatex(content.fullName);
	const escapedHeadline = escapeLatex(content.headline);
	const hasHeadline = escapedHeadline.length > 0;
	const headlineBlock = hasHeadline
		? `\\\\[4pt]\n    {\\fontsize{10.5}{14}\\selectfont\\color{inkSecondary}${escapedHeadline}}`
		: "";

	const joinedContacts = contactLines.join("\\\\\n    ");

	return [
		"\\noindent\\begin{minipage}[t]{0.52\\textwidth}",
		"  \\raggedright",
		`  {\\headingfont\\bfseries\\fontsize{21}{25}\\selectfont\\color{inkPrimary}${escapedName}}${headlineBlock}`,
		"\\end{minipage}\\hfill",
		"\\begin{minipage}[t]{0.42\\textwidth}",
		"  \\raggedright",
		"  \\fontsize{8.8}{13}\\selectfont\\color{inkSecondary}\\ignorespaces",
		`  \\noindent${joinedContacts}`,
		"\\end{minipage}",
		"\\par\\vspace{6pt}",
	].join("\n");
};

const renderSummary = (summary: string): string => {
	const trimmed = summary.trim();
	const isEmpty = trimmed.length === 0;
	if (isEmpty) {
		return "";
	}

	const rawParagraphs = trimmed.split(/\n\s*\n/);
	const escapedParagraphs: string[] = [];
	for (const paragraph of rawParagraphs) {
		const cleaned = paragraph.trim();
		const hasText = cleaned.length > 0;
		if (hasText) {
			escapedParagraphs.push(escapeLatex(cleaned));
		}
	}

	const body = escapedParagraphs.join("\n\n\\vspace{4pt}\n\n");
	return ["\\Needspace*{5\\baselineskip}", "\\section*{Summary}", body].join(
		"\n",
	);
};

const renderBulletList = (bullets: readonly string[]): string => {
	const hasBullets = bullets.length > 0;
	if (!hasBullets) {
		return "";
	}

	const items: string[] = [];
	for (const bullet of bullets) {
		const escapedBullet = escapeLatex(bullet);
		items.push(`  \\item ${escapedBullet}`);
	}

	return ["\\begin{itemize}", ...items, "\\end{itemize}"].join("\n");
};

const renderExperienceEntry = (experience: TProfileExperience): string => {
	const escapedRole = escapeLatex(experience.role);
	const escapedType = escapeLatex(experience.employmentType);
	const title = `${escapedRole} (${escapedType})`;
	const dateRange = formatDateRange(
		experience.startDate,
		experience.endDate,
		experience.isCurrent,
	);
	const escapedCompany = escapeLatex(experience.company);
	const escapedLocation = escapeLatex(experience.location);
	const hasLocation = escapedLocation.length > 0;
	const subtitle = hasLocation
		? `${escapedCompany} \\textperiodcentered\\ ${escapedLocation}`
		: escapedCompany;

	const header = `\\exphead{${title}}{${dateRange}}{${subtitle}}`;
	const bulletList = renderBulletList(experience.bullets);
	return joinNonEmpty([header, bulletList], "\n");
};

const renderExperienceSection = (
	experiences: readonly TProfileExperience[],
): string => {
	const isEmpty = experiences.length === 0;
	if (isEmpty) {
		return "";
	}

	const entries = experiences.map(renderExperienceEntry);
	const joinedEntries = entries.join("\n\\vspace{6pt}\n");
	return ["\\section*{Experience}", joinedEntries].join("\n");
};

const renderProjectEntry = (project: TProfileProject): string => {
	const escapedName = escapeLatex(project.name);
	const escapedStack = project.techStack.map(escapeLatex).join(", ");
	const escapedDescription = escapeLatex(project.description);
	const header = `\\entry{${escapedName}}{${escapedStack}}{${escapedDescription}}{}`;
	const bulletList = renderBulletList(project.bullets);
	return joinNonEmpty([header, bulletList], "\n");
};

const renderProjectsSection = (
	projects: readonly TProfileProject[],
): string => {
	const isEmpty = projects.length === 0;
	if (isEmpty) {
		return "";
	}

	const entries = projects.map(renderProjectEntry);
	const joinedEntries = entries.join("\n\\vspace{4pt}\n");
	return [
		"\\Needspace*{6\\baselineskip}",
		"\\section*{Projects}",
		joinedEntries,
	].join("\n");
};

const renderSkillsSection = (skills: readonly TProfileSkillGroup[]): string => {
	const isEmpty = skills.length === 0;
	if (isEmpty) {
		return "";
	}

	const rows: string[] = [];
	const totalRows = skills.length;
	for (let index = 0; index < totalRows; index += 1) {
		const group = skills[index];
		const isPresent = !!group;
		if (isPresent) {
			const escapedCategory = escapeLatex(group.category);
			const escapedItems = group.items.map(escapeLatex).join(", ");
			const isLast = index === totalRows - 1;
			const rowEnd = isLast ? "" : " \\\\[3pt]";
			rows.push(
				`\\textbf{\\color{inkPrimary}${escapedCategory}} & ${escapedItems}${rowEnd}`,
			);
		}
	}

	return [
		"\\Needspace*{7\\baselineskip}",
		"\\section*{Technical Skills}",
		"\\begin{tabular}{@{}p{0.90in}@{\\hspace{6pt}}p{\\dimexpr\\textwidth-0.90in-6pt\\relax}@{}}",
		...rows,
		"\\end{tabular}",
	].join("\n");
};

const renderEducationEntry = (education: TProfileEducation): string => {
	const escapedInstitution = escapeLatex(education.institution);
	const dateRange = formatDateRange(education.startDate, education.endDate);
	const escapedDegree = escapeLatex(education.degree);
	const escapedField = escapeLatex(education.field);
	const hasField = escapedField.length > 0;
	const degreeLine = hasField
		? `${escapedDegree} in ${escapedField}`
		: escapedDegree;
	const hasGpa = !!education.gpa && education.gpa.trim().length > 0;
	const fullDegree = hasGpa
		? `${degreeLine} \\enspace|\\enspace GPA: ${escapeLatex(education.gpa ?? "")}`
		: degreeLine;
	const escapedLocation = escapeLatex(education.location);

	return `\\entry{${escapedInstitution}}{${dateRange}}{${fullDegree}}{${escapedLocation}}`;
};

const renderEducationSection = (
	educationList: readonly TProfileEducation[],
): string => {
	const isEmpty = educationList.length === 0;
	if (isEmpty) {
		return "";
	}

	const entries = educationList.map(renderEducationEntry);
	return [
		"\\Needspace*{4\\baselineskip}",
		"\\section*{Education}",
		entries.join("\n\\vspace{4pt}\n"),
	].join("\n");
};

const renderAwardsSection = (awards: readonly TProfileAward[]): string => {
	const isEmpty = awards.length === 0;
	if (isEmpty) {
		return "";
	}

	const entries: string[] = [];
	for (const award of awards) {
		const escapedTitle = escapeLatex(award.title);
		const escapedDate = escapeLatex(award.date);
		const escapedIssuer = escapeLatex(award.issuer);
		entries.push(
			`\\entry{${escapedTitle}}{${escapedDate}}{${escapedIssuer}}{}`,
		);
	}

	return [
		"\\Needspace*{2.5\\baselineskip}",
		"\\section*{Honors \\& Awards}",
		entries.join("\n\\vspace{4pt}\n"),
	].join("\n");
};

const renderCertificationsSection = (
	certifications: readonly TProfileCertification[],
): string => {
	const isEmpty = certifications.length === 0;
	if (isEmpty) {
		return "";
	}

	const entries: string[] = [];
	for (const certification of certifications) {
		const escapedName = escapeLatex(certification.name);
		const escapedDate = escapeLatex(certification.date);
		const escapedIssuer = escapeLatex(certification.issuer);
		entries.push(`\\entry{${escapedName}}{${escapedDate}}{${escapedIssuer}}{}`);
	}

	return [
		"\\Needspace*{2.5\\baselineskip}",
		"\\section*{Certifications}",
		entries.join("\n\\vspace{4pt}\n"),
	].join("\n");
};

export const renderGeneralAtsTex = (content: TCvContent): string => {
	const escapedName = escapeLatex(content.fullName);
	const escapedHeadline = escapeLatex(content.headline);
	const hasHeadline = escapedHeadline.length > 0;
	const pdfTitle = hasHeadline
		? `${escapedName} - ${escapedHeadline} CV`
		: `${escapedName} - CV`;

	const sections = [
		renderHeader(content),
		renderSummary(content.summary),
		renderExperienceSection(content.experiences),
		renderProjectsSection(content.projects),
		renderSkillsSection(content.skills),
		renderEducationSection(content.education),
		renderAwardsSection(content.awards),
		renderCertificationsSection(content.certifications),
	];

	const body = joinNonEmpty(sections, "\n\n");

	return [
		"\\documentclass[10pt,a4paper]{article}",
		"\\input{preamble}",
		`\\hypersetup{pdftitle={${pdfTitle}}, pdfauthor={${escapedName}}}`,
		"\\begin{document}",
		"\\fontsize{9.5}{12.5}\\selectfont",
		body,
		"\\end{document}",
		"",
	].join("\n");
};
