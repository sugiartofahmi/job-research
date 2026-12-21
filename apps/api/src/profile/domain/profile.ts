import type { TCvContent } from "@app/schemas";
import { Context, type Effect } from "effect";
import type { EDatabase } from "#/shared/errors.ts";
import { REPO_TAG } from "#/shared/repo-tags.ts";
import type { TServiceId } from "#/shared/service-id.ts";

export type TProfileRecord = TCvContent & {
	readonly id: string;
	readonly userId: string;
	readonly sourcePdfFilePath: string | null;
	readonly createdAt: Date;
	readonly updatedAt: Date;
};

export type TProfileUpsertInput = TCvContent & {
	readonly sourcePdfFilePath: string | null;
};

export type TProfileRepo = {
	readonly findByUserId: (
		userId: string,
	) => Effect.Effect<TProfileRecord | null, EDatabase>;
	readonly upsertByUserId: (
		userId: string,
		data: TProfileUpsertInput,
	) => Effect.Effect<TProfileRecord, EDatabase>;
};

export type TProfileRepoId = TServiceId<typeof REPO_TAG.PROFILE>;

export const ProfileRepo = Context.Service<TProfileRepoId, TProfileRepo>(
	REPO_TAG.PROFILE,
);
