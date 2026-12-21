import type {
	TApplicationNotesList,
	TApplicationNotesListInput,
} from "@app/schemas";
import { A } from "@mobily/ts-belt";
import { Effect } from "effect";
import { toApplicationNoteDto } from "#/application/application/to-application-dto.ts";
import {
	APPLICATION_ERROR_MESSAGE,
	ApplicationRepo,
	type TApplicationRepoId,
} from "#/application/domain/application.ts";
import { type EDatabase, ENotFound } from "#/shared/errors.ts";

export const applicationNotesList = Effect.fn("applicationNotesList")(
	function* (
		userId: string,
		input: TApplicationNotesListInput,
	): Effect.fn.Return<
		TApplicationNotesList,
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

		const noteRecords = yield* applicationRepo.listNotesByApplicationId(
			input.applicationId,
		);
		const mappedNotes = A.map(noteRecords, toApplicationNoteDto);
		return [...mappedNotes];
	},
);
