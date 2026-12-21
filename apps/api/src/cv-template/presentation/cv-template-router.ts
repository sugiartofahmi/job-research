import { PERMISSION } from "@app/permissions";
import { cvTemplateCreate } from "#/cv-template/application/cv-template-create.ts";
import { cvTemplateDelete } from "#/cv-template/application/cv-template-delete.ts";
import { cvTemplateGet } from "#/cv-template/application/cv-template-get.ts";
import { cvTemplateList } from "#/cv-template/application/cv-template-list.ts";
import { cvTemplateUpdate } from "#/cv-template/application/cv-template-update.ts";
import { implementer, permissionGuarded } from "#/platform/orpc/implementer.ts";
import {
	effectRun,
	effectRunTransactional,
} from "#/platform/orpc/run-effect.ts";

const cvTemplateRouter = implementer.cvTemplate.router({
	list: permissionGuarded(PERMISSION.CV_TEMPLATE_READ).cvTemplate.list.handler(
		({ context }) => {
			const program = cvTemplateList();
			return effectRun(context.runtime, program);
		},
	),

	get: permissionGuarded(PERMISSION.CV_TEMPLATE_READ).cvTemplate.get.handler(
		({ input, context }) => {
			const program = cvTemplateGet(input);
			return effectRun(context.runtime, program);
		},
	),

	create: permissionGuarded(
		PERMISSION.CV_TEMPLATE_MANAGE,
	).cvTemplate.create.handler(({ input, context }) => {
		const program = cvTemplateCreate(input);
		return effectRunTransactional(context.runtime, program);
	}),

	update: permissionGuarded(
		PERMISSION.CV_TEMPLATE_MANAGE,
	).cvTemplate.update.handler(({ input, context }) => {
		const program = cvTemplateUpdate(input);
		return effectRunTransactional(context.runtime, program);
	}),

	remove: permissionGuarded(
		PERMISSION.CV_TEMPLATE_MANAGE,
	).cvTemplate.remove.handler(({ input, context }) => {
		const program = cvTemplateDelete(input);
		return effectRunTransactional(context.runtime, program);
	}),
});

export type TCvTemplateRouter = typeof cvTemplateRouter;

export const cvTemplateRouterBuild = (): TCvTemplateRouter => cvTemplateRouter;
