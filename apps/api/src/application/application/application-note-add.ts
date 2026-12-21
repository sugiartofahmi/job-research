import type { TApplicationAddNoteInput, TApplicationNote } from "@app/schemas";
import { Effect } from "effect";
import { toApplicationNoteDto } from "#/application/application/to-application-dto.ts";
import {
	APPLICATION_ERROR_MESSAGE,
	ApplicationRepo,
	type TApplicationRepoId,
} from "#/application/domain/application.ts";
import { type EDatabase, ENotFound } from "#/shared/errors.ts";

export const applicationNoteAdd = Effect.fn("applicationNoteAdd")(function* (
	userId: string,
	input: TApplicationAddNoteInput,
): Effect.fn.Return<
	TApplicationNote,
	ENotFound | EDatabase,
	TApplicationRepoId
> {
	const applicationRepo = yield* ApplicationRepo;
	const existing = yield* applicationRepo.findByIdAndUserId(
		input.applicationId,
		userId,
	);
	const isMissing = !existing;
	if (isMissing) {
		const notFoundError = new ENotFound({
			message: APPLICATION_ERROR_MESSAGE.NOT_FOUND,
		});
		return yield* notFoundError;
	}

	const createdNote = yield* applicationRepo.addNote({
		applicationId: input.applicationId,
		userId,
		category: input.category,
		title: input.title,
		content: input.content,
	});
	return toApplicationNoteDto(createdNote);
});
