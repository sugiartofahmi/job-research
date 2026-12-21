import type { TUserProfile } from "@app/schemas";
import { Effect } from "effect";
import { toUserProfileDto } from "#/profile/application/to-profile-dto.ts";
import {
	ProfileRepo,
	type TProfileRepoId,
	type TProfileUpsertInput,
} from "#/profile/domain/profile.ts";
import type { EDatabase } from "#/shared/errors.ts";

export const profileGet = (
	userId: string,
): Effect.Effect<TUserProfile, EDatabase, TProfileRepoId> =>
	Effect.gen(function* () {
		const profileRepo = yield* ProfileRepo;
		const existingRecord = yield* profileRepo.findByUserId(userId);
		const isRecordMissing = !existingRecord;
		if (isRecordMissing) {
			const emptyProfileData: TProfileUpsertInput = {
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
			};
			const upsertedRecord = yield* profileRepo.upsertByUserId(
				userId,
				emptyProfileData,
			);
			return toUserProfileDto(upsertedRecord);
		}
		return toUserProfileDto(existingRecord);
	});
