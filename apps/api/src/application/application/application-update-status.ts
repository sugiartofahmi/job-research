import {
	APPLICATION_STATUS,
	type TApplication,
	type TApplicationUpdateStatusInput,
} from "@app/schemas";
import { Effect } from "effect";
import { toApplicationDto } from "#/application/application/to-application-dto.ts";
import {
	APPLICATION_ERROR_MESSAGE,
	ApplicationRepo,
	type TApplicationRepoId,
} from "#/application/domain/application.ts";
import { EConflict, type EDatabase, ENotFound } from "#/shared/errors.ts";

export const applicationUpdateStatus = Effect.fn("applicationUpdateStatus")(
	function* (
		userId: string,
		input: TApplicationUpdateStatusInput,
	): Effect.fn.Return<
		TApplication,
		ENotFound | EConflict | EDatabase,
		TApplicationRepoId
	> {
		const applicationRepo = yield* ApplicationRepo;
		const existing = yield* applicationRepo.findByIdAndUserId(input.id, userId);
		const isMissing = !existing;
		if (isMissing) {
			const notFoundError = new ENotFound({
				message: APPLICATION_ERROR_MESSAGE.NOT_FOUND,
			});
			return yield* notFoundError;
		}

		const isAppliedStatus = input.status === APPLICATION_STATUS.APPLIED;
		const hasExistingAppliedAt = !!existing.appliedAt;
		const shouldSetAppliedAt = isAppliedStatus && !hasExistingAppliedAt;
		const nextAppliedAt = shouldSetAppliedAt ? new Date() : existing.appliedAt;

		const expectedVersion = input.version;
		const hasExpectedVersion = !!expectedVersion;
		if (hasExpectedVersion) {
			const updatedWithVersion = yield* applicationRepo.updateStatusWithVersion(
				{
					id: input.id,
					userId,
					status: input.status,
					version: expectedVersion,
					appliedAt: nextAppliedAt,
				},
			);
			const isConflict = !updatedWithVersion;
			if (isConflict) {
				const conflictError = new EConflict({
					message: APPLICATION_ERROR_MESSAGE.VERSION_CONFLICT,
				});
				return yield* conflictError;
			}
			return toApplicationDto(updatedWithVersion);
		}

		const updated = yield* applicationRepo.updateStatus({
			id: input.id,
			userId,
			status: input.status,
			appliedAt: nextAppliedAt,
		});
		const isUpdateMissing = !updated;
		if (isUpdateMissing) {
			const notFoundError = new ENotFound({
				message: APPLICATION_ERROR_MESSAGE.NOT_FOUND,
			});
			return yield* notFoundError;
		}
		return toApplicationDto(updated);
	},
);
