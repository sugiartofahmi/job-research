import { PERMISSION } from "@app/permissions";
import { jobSearchCreate } from "#/job-search/application/job-search-create.ts";
import { jobSearchGet } from "#/job-search/application/job-search-get.ts";
import { jobSearchList } from "#/job-search/application/job-search-list.ts";
import { jobSearchOptions } from "#/job-search/application/job-search-options.ts";
import { implementer, permissionGuarded } from "#/platform/orpc/implementer.ts";
import { effectRun } from "#/platform/orpc/run-effect.ts";

const jobSearchRouter = implementer.jobSearch.router({
	list: permissionGuarded(PERMISSION.JOB_SEARCH_READ).jobSearch.list.handler(
		({ input, context }) => {
			const program = jobSearchList(context.session.user.id, input);
			return effectRun(context.runtime, program);
		},
	),

	options: permissionGuarded(
		PERMISSION.JOB_SEARCH_READ,
	).jobSearch.options.handler(() => jobSearchOptions()),

	get: permissionGuarded(PERMISSION.JOB_SEARCH_READ).jobSearch.get.handler(
		({ input, context }) => {
			const program = jobSearchGet(context.session.user.id, input);
			return effectRun(context.runtime, program);
		},
	),

	create: permissionGuarded(
		PERMISSION.JOB_SEARCH_CREATE,
	).jobSearch.create.handler(({ input, context }) => {
		const program = jobSearchCreate(context.session.user.id, input);
		return effectRun(context.runtime, program);
	}),
});

export type TJobSearchRouter = typeof jobSearchRouter;

export const jobSearchRouterBuild = (): TJobSearchRouter => jobSearchRouter;
