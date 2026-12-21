import type { TApplication, TApplicationIdInput } from "@app/schemas";
import { Effect } from "effect";
import { toApplicationDto } from "#/application/application/to-application-dto.ts";
import {
	APPLICATION_ERROR_MESSAGE,
	ApplicationRepo,
	type TApplicationRepoId,
} from "#/application/domain/application.ts";
import { type EDatabase, ENotFound } from "#/shared/errors.ts";

export const applicationGet = Effect.fn("applicationGet")(function* (
	userId: string,
	input: TApplicationIdInput,
): Effect.fn.Return<TApplication, ENotFound | EDatabase, TApplicationRepoId> {
	const applicationRepo = yield* ApplicationRepo;
	const record = yield* applicationRepo.findByIdAndUserId(input.id, userId);
	const isRecordMissing = !record;
	if (isRecordMissing) {
		const notFoundError = new ENotFound({
			message: APPLICATION_ERROR_MESSAGE.NOT_FOUND,
		});
		return yield* notFoundError;
	}
	return toApplicationDto(record);
});
