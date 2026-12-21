import { PERMISSION } from "@app/permissions";
import { applicationCreateManual } from "#/application/application/application-create-manual.ts";
import { applicationGet } from "#/application/application/application-get.ts";
import { applicationGetCvPdf } from "#/application/application/application-get-cv-pdf.ts";
import { applicationList } from "#/application/application/application-list.ts";
import { applicationNoteAdd } from "#/application/application/application-note-add.ts";
import { applicationNoteDelete } from "#/application/application/application-note-delete.ts";
import { applicationNotesList } from "#/application/application/application-notes-list.ts";
import { applicationRecompileCv } from "#/application/application/application-recompile-cv.ts";
import { applicationRemove } from "#/application/application/application-remove.ts";
import { applicationSelectBatch } from "#/application/application/application-select-batch.ts";
import { applicationUpdateCv } from "#/application/application/application-update-cv.ts";
import { applicationUpdateStatus } from "#/application/application/application-update-status.ts";
import { implementer, permissionGuarded } from "#/platform/orpc/implementer.ts";
import {
	effectRun,
	effectRunTransactional,
} from "#/platform/orpc/run-effect.ts";

const applicationRouter = implementer.application.router({
	selectBatch: permissionGuarded(
		PERMISSION.APPLICATION_CREATE,
	).application.selectBatch.handler(({ input, context }) => {
		const program = applicationSelectBatch(context.session.user.id, input);
		return effectRunTransactional(context.runtime, program);
	}),

	createManual: permissionGuarded(
		PERMISSION.APPLICATION_CREATE,
	).application.createManual.handler(({ input, context }) => {
		const program = applicationCreateManual(context.session.user.id, input);
		return effectRunTransactional(context.runtime, program);
	}),

	list: permissionGuarded(PERMISSION.APPLICATION_READ).application.list.handler(
		({ input, context }) => {
			const program = applicationList(context.session.user.id, input);
			return effectRun(context.runtime, program);
		},
	),

	get: permissionGuarded(PERMISSION.APPLICATION_READ).application.get.handler(
		({ input, context }) => {
			const program = applicationGet(context.session.user.id, input);
			return effectRun(context.runtime, program);
		},
	),

	updateStatus: permissionGuarded(
		PERMISSION.APPLICATION_UPDATE,
	).application.updateStatus.handler(({ input, context }) => {
		const program = applicationUpdateStatus(context.session.user.id, input);
		return effectRunTransactional(context.runtime, program);
	}),

	updateCv: permissionGuarded(
		PERMISSION.APPLICATION_UPDATE,
	).application.updateCv.handler(({ input, context }) => {
		const program = applicationUpdateCv(context.session.user.id, input);
		return effectRunTransactional(context.runtime, program);
	}),

	recompileCv: permissionGuarded(
		PERMISSION.APPLICATION_UPDATE,
	).application.recompileCv.handler(({ input, context }) => {
		const program = applicationRecompileCv({
			userId: context.session.user.id,
			input,
		});
		return effectRun(context.runtime, program);
	}),

	getCvPdf: permissionGuarded(
		PERMISSION.APPLICATION_READ,
	).application.getCvPdf.handler(({ input, context }) => {
		const program = applicationGetCvPdf(context.session.user.id, input);
		return effectRun(context.runtime, program);
	}),

	remove: permissionGuarded(
		PERMISSION.APPLICATION_DELETE,
	).application.remove.handler(({ input, context }) => {
		const program = applicationRemove(context.session.user.id, input);
		return effectRunTransactional(context.runtime, program);
	}),

	notesList: permissionGuarded(
		PERMISSION.APPLICATION_READ,
	).application.notesList.handler(({ input, context }) => {
		const program = applicationNotesList(context.session.user.id, input);
		return effectRun(context.runtime, program);
	}),

	addNote: permissionGuarded(
		PERMISSION.APPLICATION_UPDATE,
	).application.addNote.handler(({ input, context }) => {
		const program = applicationNoteAdd(context.session.user.id, input);
		return effectRunTransactional(context.runtime, program);
	}),

	deleteNote: permissionGuarded(
		PERMISSION.APPLICATION_UPDATE,
	).application.deleteNote.handler(({ input, context }) => {
		const program = applicationNoteDelete(context.session.user.id, input);
		return effectRunTransactional(context.runtime, program);
	}),
});

export type TApplicationRouter = typeof applicationRouter;

export const applicationRouterBuild = (): TApplicationRouter =>
	applicationRouter;
