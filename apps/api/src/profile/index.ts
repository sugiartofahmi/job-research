import {
	ProfileRepo,
	type TProfileRecord,
	type TProfileRepoId,
	type TProfileUpsertInput,
} from "#/profile/domain/profile.ts";
import { profileRepoLayer } from "#/profile/infrastructure/profile-repository.ts";
import {
	profileRouterBuild,
	type TProfileRouter,
} from "#/profile/presentation/profile-router.ts";

export { ProfileRepo };
export type {
	TProfileRecord,
	TProfileRepoId,
	TProfileRouter,
	TProfileUpsertInput,
};

export const profileModule: {
	layer: typeof profileRepoLayer;
	routerBuild: typeof profileRouterBuild;
} = {
	layer: profileRepoLayer,
	routerBuild: profileRouterBuild,
};
