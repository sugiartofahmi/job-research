import type {
	TCvTemplate,
	TProfileAward,
	TProfileCertification,
	TProfileEducation,
	TProfileExperience,
	TProfileProject,
	TProfileSkillGroup,
	TUserProfile,
} from "@app/schemas";

const escapeHtml = (value: string): string =>
	value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&#39;");

const formatRange = (
	startDate: string,
	endDate: string | null,
	isCurrent = false,
): string => {
	const escapedStart = escapeHtml(startDate);
	const isOngoing = isCurrent || endDate === null || endDate.length === 0;
	const endLabel = isOngoing ? "Present" : escapeHtml(endDate);
	return `${escapedStart} - ${endLabel}`;
};

const renderBulletsHtml = (bullets: readonly string[]): string => {
	const isEmpty = bullets.length === 0;
	if (isEmpty) {
		return "";
	}
	const itemsHtml = bullets
		.map((bullet) => `<li>${escapeHtml(bullet)}</li>`)
		.join("");
	return `<ul>${itemsHtml}</ul>`;
};

const renderExperiencesHtml = (
	experiences: readonly TProfileExperience[],
): string => {
	const isEmpty = experiences.length === 0;
	if (isEmpty) {
		return "";
	}
	const rows = experiences
		.map((item) => {
			const role = escapeHtml(item.role);
			const type = escapeHtml(item.employmentType);
			const company = escapeHtml(item.company);
			const location = escapeHtml(item.location);
			const dates = formatRange(item.startDate, item.endDate, item.isCurrent);
			const hasLocation = location.length > 0;
			const subtitle = hasLocation ? `${company} · ${location}` : company;
			const bulletsHtml = renderBulletsHtml(item.bullets);
			return `<div class="entry"><div class="row"><strong>${role} (${type})</strong><span>${dates}</span></div><div class="sub">${subtitle}</div>${bulletsHtml}</div>`;
		})
		.join("");
	return `<section><h2>Experience</h2>${rows}</section>`;
};

const renderProjectsHtml = (projects: readonly TProfileProject[]): string => {
	const isEmpty = projects.length === 0;
	if (isEmpty) {
		return "";
	}
	const rows = projects
		.map((item) => {
			const name = escapeHtml(item.name);
			const tech = item.techStack.map(escapeHtml).join(", ");
			const description = escapeHtml(item.description);
			const bulletsHtml = renderBulletsHtml(item.bullets);
			const hasTech = tech.length > 0;
			const techBadge = hasTech ? `<span>${tech}</span>` : "";
			const hasDescription = description.length > 0;
			const descriptionHtml = hasDescription ? `<p>${description}</p>` : "";
			return `<div class="entry"><div class="row"><strong>${name}</strong>${techBadge}</div>${descriptionHtml}${bulletsHtml}</div>`;
		})
		.join("");
	return `<section><h2>Projects</h2>${rows}</section>`;
};

const renderSkillsHtml = (skills: readonly TProfileSkillGroup[]): string => {
	const isEmpty = skills.length === 0;
	if (isEmpty) {
		return "";
	}
	const rows = skills
		.map((group) => {
			const category = escapeHtml(group.category);
			const items = group.items.map(escapeHtml).join(", ");
			return `<div class="skill-row"><strong>${category}:</strong> ${items}</div>`;
		})
		.join("");
	return `<section><h2>Technical Skills</h2>${rows}</section>`;
};

const renderEducationHtml = (
	education: readonly TProfileEducation[],
): string => {
	const isEmpty = education.length === 0;
	if (isEmpty) {
		return "";
	}
	const rows = education
		.map((item) => {
			const institution = escapeHtml(item.institution);
			const degree = escapeHtml(item.degree);
			const field = escapeHtml(item.field);
			const location = escapeHtml(item.location);
			const dates = formatRange(item.startDate, item.endDate);
			const hasField = field.length > 0;
			const degreeLine = hasField ? `${degree} in ${field}` : degree;
			const gpaText = item.gpa ? escapeHtml(item.gpa) : "";
			const hasGpa = gpaText.length > 0;
			const detail = hasGpa ? `${degreeLine} | GPA: ${gpaText}` : degreeLine;
			return `<div class="entry"><div class="row"><strong>${institution}</strong><span>${dates}</span></div><div class="sub">${detail}${location ? ` · ${location}` : ""}</div></div>`;
		})
		.join("");
	return `<section><h2>Education</h2>${rows}</section>`;
};

const renderAwardsHtml = (awards: readonly TProfileAward[]): string => {
	const isEmpty = awards.length === 0;
	if (isEmpty) {
		return "";
	}
	const rows = awards
		.map((item) => {
			const title = escapeHtml(item.title);
			const issuer = escapeHtml(item.issuer);
			const date = escapeHtml(item.date);
			return `<div class="entry"><div class="row"><strong>${title}</strong><span>${date}</span></div><div class="sub">${issuer}</div></div>`;
		})
		.join("");
	return `<section><h2>Honors & Awards</h2>${rows}</section>`;
};

const renderCertificationsHtml = (
	certifications: readonly TProfileCertification[],
): string => {
	const isEmpty = certifications.length === 0;
	if (isEmpty) {
		return "";
	}
	const rows = certifications
		.map((item) => {
			const name = escapeHtml(item.name);
			const issuer = escapeHtml(item.issuer);
			const date = escapeHtml(item.date);
			return `<div class="entry"><div class="row"><strong>${name}</strong><span>${date}</span></div><div class="sub">${issuer}</div></div>`;
		})
		.join("");
	return `<section><h2>Certifications</h2>${rows}</section>`;
};

export const buildCvPreviewHtml = (
	profile: TUserProfile,
	template: TCvTemplate,
): string => {
	const content = profile.cvContent;
	const fullName = escapeHtml(profile.fullName ?? content.fullName);
	const headline = escapeHtml(profile.headline ?? content.headline);
	const email = escapeHtml(profile.email ?? content.email);
	const phone = escapeHtml(profile.phone ?? content.phone);
	const location = escapeHtml(profile.location ?? content.location);
	const summary = escapeHtml(profile.summary ?? content.summary);
	const templateName = escapeHtml(template.name);

	const contactParts = [
		email,
		phone,
		location,
		profile.linkedinUrl ? escapeHtml(profile.linkedinUrl) : "",
		profile.portfolioUrl ? escapeHtml(profile.portfolioUrl) : "",
	].filter((part) => part.length > 0);
	const contactLine = contactParts.join(" · ");

	const hasHeadline = headline.length > 0;
	const headlineHtml = hasHeadline ? `<p class="headline">${headline}</p>` : "";
	const hasSummary = summary.length > 0;
	const summaryHtml = hasSummary
		? `<section><h2>Summary</h2><p>${summary}</p></section>`
		: "";

	const bodySections = [
		summaryHtml,
		renderExperiencesHtml(content.experiences),
		renderProjectsHtml(content.projects),
		renderSkillsHtml(content.skills),
		renderEducationHtml(content.education),
		renderAwardsHtml(content.awards),
		renderCertificationsHtml(content.certifications),
	]
		.filter((section) => section.length > 0)
		.join("");

	const displayName = fullName.length > 0 ? fullName : "Untitled Profile";

	return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${displayName} - ${templateName}</title>
<style>
  body { font-family: Georgia, "Times New Roman", serif; color: #111827; margin: 28px 32px; line-height: 1.45; font-size: 13px; }
  .template-tag { font-family: system-ui, sans-serif; font-size: 11px; color: #6b7280; margin-bottom: 12px; text-transform: uppercase; letter-spacing: 0.06em; }
  header { border-bottom: 1.5px solid #111827; padding-bottom: 10px; margin-bottom: 14px; }
  h1 { margin: 0; font-size: 22px; letter-spacing: 0.01em; }
  .headline { margin: 4px 0 6px; color: #374151; font-size: 13px; }
  .contacts { font-family: system-ui, sans-serif; font-size: 11.5px; color: #4b5563; }
  section { margin-top: 14px; }
  h2 { font-family: system-ui, sans-serif; font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; border-bottom: 1px solid #d1d5db; padding-bottom: 3px; margin: 0 0 8px; }
  .entry { margin-bottom: 10px; }
  .row { display: flex; justify-content: space-between; gap: 12px; }
  .sub { color: #4b5563; font-size: 12px; margin-top: 2px; }
  ul { margin: 4px 0 0 18px; padding: 0; }
  li { margin-bottom: 2px; }
  .skill-row { margin-bottom: 4px; }
  p { margin: 4px 0; }
</style>
</head>
<body>
  <div class="template-tag">Template: ${templateName}</div>
  <header>
    <h1>${displayName}</h1>
    ${headlineHtml}
    <div class="contacts">${contactLine}</div>
  </header>
  ${bodySections}
</body>
</html>`;
};
