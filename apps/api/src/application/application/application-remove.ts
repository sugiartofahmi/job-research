import type { TApplicationIdInput } from "@app/schemas";
import { Effect } from "effect";
import {
	APPLICATION_ERROR_MESSAGE,
	ApplicationRepo,
	type TApplicationRepoId,
} from "#/application/domain/application.ts";
import { type EDatabase, ENotFound } from "#/shared/errors.ts";

export const applicationRemove = Effect.fn("applicationRemove")(function* (
	userId: string,
	input: TApplicationIdInput,
): Effect.fn.Return<
	TApplicationIdInput,
	ENotFound | EDatabase,
	TApplicationRepoId
> {
	const applicationRepo = yield* ApplicationRepo;
	const isRemoved = yield* applicationRepo.removeByIdAndUserId(
		input.id,
		userId,
	);
	const isNotFound = !isRemoved;
	if (isNotFound) {
		const notFoundError = new ENotFound({
			message: APPLICATION_ERROR_MESSAGE.NOT_FOUND,
		});
		return yield* notFoundError;
	}
	return { id: input.id };
});
