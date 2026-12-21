import {
	applicationSchema,
	applicationSelectBatchInputSchema,
	applicationCreateManualInputSchema,
	applicationBatchCreateOutputSchema,
	applicationIdInputSchema,
	applicationListInputSchema,
	applicationListSchema,
	applicationUpdateStatusInputSchema,
	applicationUpdateCvInputSchema,
	applicationRecompileCvInputSchema,
	applicationCvPdfOutputSchema,
	applicationNotesListInputSchema,
	applicationNotesListSchema,
	applicationNoteSchema,
	applicationAddNoteInputSchema,
	applicationDeleteNoteInputSchema,
	applicationDeleteNoteOutputSchema,
} from "@app/schemas";
import { oc } from "@orpc/contract";
import { HTTP_METHOD } from "./http-methods.ts";
import { ROUTE_PATH } from "./route-paths.ts";

export const applicationContract = {
	selectBatch: oc
		.route({
			method: HTTP_METHOD.POST,
			path: ROUTE_PATH.APPLICATIONS_BATCH,
		})
		.input(applicationSelectBatchInputSchema)
		.output(applicationBatchCreateOutputSchema),

	createManual: oc
		.route({ method: HTTP_METHOD.POST, path: ROUTE_PATH.APPLICATIONS })
		.input(applicationCreateManualInputSchema)
		.output(applicationSchema),

	list: oc
		.route({ method: HTTP_METHOD.GET, path: ROUTE_PATH.APPLICATIONS })
		.input(applicationListInputSchema)
		.output(applicationListSchema),

	get: oc
		.route({ method: HTTP_METHOD.GET, path: ROUTE_PATH.APPLICATION })
		.input(applicationIdInputSchema)
		.output(applicationSchema),

	updateStatus: oc
		.route({
			method: HTTP_METHOD.PATCH,
			path: ROUTE_PATH.APPLICATION,
		})
		.input(applicationUpdateStatusInputSchema)
		.output(applicationSchema),

	updateCv: oc
		.route({ method: HTTP_METHOD.PATCH, path: ROUTE_PATH.APPLICATION_CV })
		.input(applicationUpdateCvInputSchema)
		.output(applicationSchema),

	recompileCv: oc
		.route({
			method: HTTP_METHOD.POST,
			path: ROUTE_PATH.APPLICATION_CV_RECOMPILE,
		})
		.input(applicationRecompileCvInputSchema)
		.output(applicationSchema),

	getCvPdf: oc
		.route({ method: HTTP_METHOD.GET, path: ROUTE_PATH.APPLICATION_CV_PDF })
		.input(applicationIdInputSchema)
		.output(applicationCvPdfOutputSchema),

	remove: oc
		.route({ method: HTTP_METHOD.DELETE, path: ROUTE_PATH.APPLICATION })
		.input(applicationIdInputSchema)
		.output(applicationIdInputSchema),

	notesList: oc
		.route({
			method: HTTP_METHOD.GET,
			path: ROUTE_PATH.APPLICATION_NOTES,
		})
		.input(applicationNotesListInputSchema)
		.output(applicationNotesListSchema),

	addNote: oc
		.route({
			method: HTTP_METHOD.POST,
			path: ROUTE_PATH.APPLICATION_NOTES,
		})
		.input(applicationAddNoteInputSchema)
		.output(applicationNoteSchema),

	deleteNote: oc
		.route({
			method: HTTP_METHOD.DELETE,
			path: ROUTE_PATH.APPLICATION_NOTE,
		})
		.input(applicationDeleteNoteInputSchema)
		.output(applicationDeleteNoteOutputSchema),
};
