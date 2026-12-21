import {
	PROFILE_LINK_TYPE,
	type TProfileLink,
	type TProfileLinkType,
	type TProfileUpdateInput,
	type TUserProfile,
} from "@app/schemas";
import { Effect } from "effect";
import { toUserProfileDto } from "#/profile/application/to-profile-dto.ts";
import {
	ProfileRepo,
	type TProfileRepoId,
	type TProfileUpsertInput,
} from "#/profile/domain/profile.ts";
import type { EDatabase } from "#/shared/errors.ts";

type TMergeLinkInput = {
	readonly links: readonly TProfileLink[];
	readonly linkType: TProfileLinkType;
	readonly label: string;
	readonly urlValue: string | null | undefined;
};

const createEmptyProfileData = (): TProfileUpsertInput => ({
	fullName: "",
	headline: "",
	email: "",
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
	sourcePdfFilePath: null,
});

const mergeLinkByType = (input: TMergeLinkInput): TProfileLink[] => {
	const urlValue = input.urlValue;
	const isUnchanged = urlValue === undefined;
	if (isUnchanged) {
		return [...input.links];
	}
	const remainingLinks = input.links.filter(
		(item) => item.type !== input.linkType,
	);
	const isRemoval = !urlValue;
	if (isRemoval) {
		return remainingLinks;
	}
	return [
		...remainingLinks,
		{ type: input.linkType, label: input.label, url: urlValue },
	];
};

const resolveScalar = (
	patchValue: string | null | undefined,
	fallbackValue: string,
): string => {
	const isUnchanged = patchValue === undefined;
	if (isUnchanged) {
		return fallbackValue;
	}
	const isCleared = patchValue === null;
	if (isCleared) {
		return "";
	}
	return patchValue;
};

export const profileUpsert = (
	userId: string,
	input: TProfileUpdateInput,
): Effect.Effect<TUserProfile, EDatabase, TProfileRepoId> =>
	Effect.gen(function* () {
		const profileRepo = yield* ProfileRepo;
		const existingRecord = yield* profileRepo.findByUserId(userId);
		const hasExistingRecord = !!existingRecord;
		const baseData: TProfileUpsertInput = hasExistingRecord
			? {
					fullName: existingRecord.fullName,
					headline: existingRecord.headline,
					email: existingRecord.email,
					phone: existingRecord.phone,
					location: existingRecord.location,
					links: [...existingRecord.links],
					summary: existingRecord.summary,
					skills: [...existingRecord.skills],
					experiences: [...existingRecord.experiences],
					projects: [...existingRecord.projects],
					education: [...existingRecord.education],
					awards: [...existingRecord.awards],
					certifications: [...existingRecord.certifications],
					sourcePdfFilePath: existingRecord.sourcePdfFilePath,
				}
			: createEmptyProfileData();

		const cvContent = input.cvContent;
		const hasCvContent = !!cvContent;
		const contentBase: TProfileUpsertInput = hasCvContent
			? {
					...cvContent,
					links: [...cvContent.links],
					skills: [...cvContent.skills],
					experiences: [...cvContent.experiences],
					projects: [...cvContent.projects],
					education: [...cvContent.education],
					awards: [...cvContent.awards],
					certifications: [...cvContent.certifications],
					sourcePdfFilePath: baseData.sourcePdfFilePath,
				}
			: baseData;

		const withLinkedin = mergeLinkByType({
			links: contentBase.links,
			linkType: PROFILE_LINK_TYPE.LINKEDIN,
			label: "LinkedIn",
			urlValue: input.linkedinUrl,
		});
		const finalLinks = mergeLinkByType({
			links: withLinkedin,
			linkType: PROFILE_LINK_TYPE.PORTFOLIO,
			label: "Portfolio",
			urlValue: input.portfolioUrl,
		});

		const upsertData: TProfileUpsertInput = {
			...contentBase,
			fullName: resolveScalar(input.fullName, contentBase.fullName),
			headline: resolveScalar(input.headline, contentBase.headline),
			summary: resolveScalar(input.summary, contentBase.summary),
			location: resolveScalar(input.location, contentBase.location),
			phone: resolveScalar(input.phone, contentBase.phone),
			email: resolveScalar(input.email, contentBase.email),
			links: finalLinks,
		};

		const upsertedRecord = yield* profileRepo.upsertByUserId(
			userId,
			upsertData,
		);
		return toUserProfileDto(upsertedRecord);
	});
