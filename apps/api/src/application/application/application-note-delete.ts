import type {
	TApplicationDeleteNoteInput,
	TApplicationDeleteNoteOutput,
} from "@app/schemas";
import { Effect } from "effect";
import {
	APPLICATION_ERROR_MESSAGE,
	ApplicationRepo,
	type TApplicationRepoId,
} from "#/application/domain/application.ts";
import { type EDatabase, ENotFound } from "#/shared/errors.ts";

export const applicationNoteDelete = Effect.fn("applicationNoteDelete")(
	function* (
		userId: string,
		input: TApplicationDeleteNoteInput,
	): Effect.fn.Return<
		TApplicationDeleteNoteOutput,
		ENotFound | EDatabase,
		TApplicationRepoId
	> {
		const applicationRepo = yield* ApplicationRepo;
		const existing = yield* applicationRepo.findByIdAndUserId(
			input.applicationId,
			userId,
		);
		const isApplicationMissing = !existing;
		if (isApplicationMissing) {
			const notFoundError = new ENotFound({
				message: APPLICATION_ERROR_MESSAGE.NOT_FOUND,
			});
			return yield* notFoundError;
		}

		const isDeleted = yield* applicationRepo.deleteNoteById({
			noteId: input.noteId,
			applicationId: input.applicationId,
			userId,
		});
		const isNoteMissing = !isDeleted;
		if (isNoteMissing) {
			const noteNotFoundError = new ENotFound({
				message: APPLICATION_ERROR_MESSAGE.NOTE_NOT_FOUND,
			});
			return yield* noteNotFoundError;
		}

		return { id: input.noteId };
	},
);
