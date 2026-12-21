import type { TCvTemplateKey } from "@app/schemas";
import { Context, type Effect } from "effect";
import type { TBaseRow } from "#/shared/base-row.ts";
import type { EConflict, EDatabase } from "#/shared/errors.ts";
import { REPO_TAG } from "#/shared/repo-tags.ts";
import type { TServiceId } from "#/shared/service-id.ts";

export type TCvTemplateRow = TBaseRow & {
	readonly key: TCvTemplateKey | string;
	readonly name: string;
	readonly description: string;
	readonly thumbnailFilePath: string | null;
	readonly isActive: boolean;
	readonly isDefault: boolean;
	readonly version: number;
};

export type TCvTemplateRepoCreateInput = {
	readonly key: TCvTemplateKey;
	readonly name: string;
	readonly description: string;
	readonly thumbnailFilePath: string | null;
	readonly isActive: boolean;
	readonly isDefault: boolean;
};

export type TCvTemplateRepoUpdateInput = {
	readonly id: string;
	readonly name?: string;
	readonly description?: string;
	readonly thumbnailFilePath?: string | null;
	readonly isActive?: boolean;
	readonly isDefault?: boolean;
};

export type TCvTemplateRepo = {
	readonly listActive: () => Effect.Effect<TCvTemplateRow[], EDatabase>;
	readonly listAll: () => Effect.Effect<TCvTemplateRow[], EDatabase>;
	readonly findById: (
		id: string,
	) => Effect.Effect<TCvTemplateRow | null, EDatabase>;
	readonly findByKey: (
		key: TCvTemplateKey,
	) => Effect.Effect<TCvTemplateRow | null, EDatabase>;
	readonly create: (
		input: TCvTemplateRepoCreateInput,
	) => Effect.Effect<TCvTemplateRow, EDatabase | EConflict>;
	readonly updateById: (
		input: TCvTemplateRepoUpdateInput,
	) => Effect.Effect<TCvTemplateRow | null, EDatabase>;
	readonly deleteById: (id: string) => Effect.Effect<boolean, EDatabase>;
};

export type TCvTemplateRepoId = TServiceId<typeof REPO_TAG.CV_TEMPLATE>;

export const CvTemplateRepo = Context.Service<
	TCvTemplateRepoId,
	TCvTemplateRepo
>(REPO_TAG.CV_TEMPLATE);
