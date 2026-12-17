import { HTTP_METHOD } from "@app/contract";
import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { HTTP_STATUS } from "#/platform/http/http-status.ts";
import {
	bodyLimitMount,
	REQUEST_BODY_MAX_BYTES,
} from "#/platform/http/mount-body-limit.ts";

const ORDINARY_PATH = "/api/users";
const OVER_BY = 1;

const appBuild = (): Hono => {
	const app = new Hono();
	bodyLimitMount(app);
	app.post("*", async (context): Promise<Response> => {
		await context.req.arrayBuffer();
		return context.body(null, HTTP_STATUS.NO_CONTENT);
	});
	return app;
};

const post = async (
	app: Hono,
	path: string,
	bytes: number,
): Promise<Response> =>
	await app.request(path, {
		method: HTTP_METHOD.POST,
		body: new Uint8Array(bytes),
	});

describe("bodyLimitMount", () => {
	it("refuses a body over the general limit on an ordinary route", async (): Promise<void> => {
		const response = await post(
			appBuild(),
			ORDINARY_PATH,
			REQUEST_BODY_MAX_BYTES + OVER_BY,
		);

		expect(response.status).toBe(HTTP_STATUS.PAYLOAD_TOO_LARGE);
	});

	it("accepts a body within the general limit", async (): Promise<void> => {
		const response = await post(
			appBuild(),
			ORDINARY_PATH,
			REQUEST_BODY_MAX_BYTES,
		);

		expect(response.status).toBe(HTTP_STATUS.NO_CONTENT);
	});
});
