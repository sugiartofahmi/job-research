import {
	cvContentSchema,
	PROFILE_LINK_TYPE,
	type TCvContent,
	type TUserProfile,
	userProfileSchema,
} from "@app/schemas";
import type { TProfileRecord } from "#/profile/domain/profile.ts";

export const toCvContentDto = (record: TProfileRecord): TCvContent => {
	const payload = {
		fullName: record.fullName,
		headline: record.headline,
		email: record.email,
		phone: record.phone,
		location: record.location,
		links: [...record.links],
		summary: record.summary,
		skills: [...record.skills],
		experiences: [...record.experiences],
		projects: [...record.projects],
		education: [...record.education],
		awards: [...record.awards],
		certifications: [...record.certifications],
	};
	return cvContentSchema.parse(payload);
};

export const toUserProfileDto = (record: TProfileRecord): TUserProfile => {
	const linkedinLink = record.links.find(
		(link) => link.type === PROFILE_LINK_TYPE.LINKEDIN,
	);
	const portfolioLink = record.links.find(
		(link) => link.type === PROFILE_LINK_TYPE.PORTFOLIO,
	);
	const hasLinkedin = !!linkedinLink;
	const hasPortfolio = !!portfolioLink;
	const linkedinUrl = hasLinkedin ? linkedinLink.url : null;
	const portfolioUrl = hasPortfolio ? portfolioLink.url : null;
	const cvContent = toCvContentDto(record);
	const createdAtIso = record.createdAt.toISOString();
	const updatedAtIso = record.updatedAt.toISOString();
	const payload = {
		id: record.id,
		userId: record.userId,
		fullName: record.fullName,
		headline: record.headline,
		summary: record.summary,
		location: record.location,
		phone: record.phone,
		email: record.email,
		linkedinUrl,
		portfolioUrl,
		cvContent,
		rawCvFileKey: record.sourcePdfFilePath,
		defaultCvTemplateId: null,
		createdAt: createdAtIso,
		updatedAt: updatedAtIso,
	};
	return userProfileSchema.parse(payload);
};
