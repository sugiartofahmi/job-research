import { PERMISSION } from "@app/permissions";
import { implementer, permissionGuarded } from "#/platform/orpc/implementer.ts";
import {
	effectRun,
	effectRunTransactional,
} from "#/platform/orpc/run-effect.ts";
import { profileGet } from "#/profile/application/profile-get.ts";
import { profileParseCv } from "#/profile/application/profile-parse-cv.ts";
import { profilePreviewCv } from "#/profile/application/profile-preview-cv.ts";
import { profileUpsert } from "#/profile/application/profile-upsert.ts";

const profileRouter = implementer.profile.router({
	get: permissionGuarded(PERMISSION.PROFILE_READ).profile.get.handler(
		({ context }) => {
			const program = profileGet(context.session.user.id);
			return effectRun(context.runtime, program);
		},
	),

	update: permissionGuarded(PERMISSION.PROFILE_UPDATE).profile.update.handler(
		({ input, context }) => {
			const program = profileUpsert(context.session.user.id, input);
			return effectRunTransactional(context.runtime, program);
		},
	),

	parseCv: permissionGuarded(PERMISSION.PROFILE_UPDATE).profile.parseCv.handler(
		({ input, context }) => {
			const program = profileParseCv(context.session.user.id, input.pdfBase64);
			return effectRun(context.runtime, program);
		},
	),

	previewCv: permissionGuarded(
		PERMISSION.PROFILE_READ,
	).profile.previewCv.handler(({ input, context }) => {
		const program = profilePreviewCv(input.cvTemplateId);
		return effectRun(context.runtime, program);
	}),
});

export type TProfileRouter = typeof profileRouter;

export const profileRouterBuild = (): TProfileRouter => profileRouter;
