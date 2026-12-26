import { ERROR_MESSAGE } from "@app/messages";
import { ORPCError } from "@orpc/server";
import { Effect } from "effect";
import { describe, expect, it } from "vitest";
import type { TAppRuntime, TAppRuntimeServices } from "#/bootstrap/compose.ts";
import { effectRun } from "#/platform/orpc/run-effect.ts";
import { EBadRequest, EInternal } from "#/shared/errors.ts";

const SENSITIVE_ENGINE_DETAIL =
	"Gemini 503 Service Unavailable at api.key=secret";

const fakeRuntime = {
	runPromise: <A, E>(
		effect: Effect.Effect<A, E, TAppRuntimeServices>,
	): Promise<A> => {
		const runnable = effect as unknown as Effect.Effect<A, E, never>;
		return Effect.runPromise(runnable);
	},
} as unknown as TAppRuntime;

describe("effectRun error masking", () => {
	it("maps EInternal to HTTP 500 generic message without leaking cause", async () => {
		const cause = new Error(SENSITIVE_ENGINE_DETAIL);
		const internalError = new EInternal({ cause });
		const program = Effect.fail(internalError) as unknown as Effect.Effect<
			never,
			EInternal,
			TAppRuntimeServices
		>;

		let caught: unknown = null;
		try {
			await effectRun(fakeRuntime, program);
		} catch (error) {
			caught = error;
		}

		expect(caught).toBeInstanceOf(ORPCError);
		const orpcError = caught as ORPCError<string, undefined>;
		expect(orpcError.code).toBe("INTERNAL_SERVER_ERROR");
		expect(orpcError.message).toBe(ERROR_MESSAGE.INTERNAL);
		expect(orpcError.cause).toBeUndefined();
		const errorJson = orpcError.toJSON();
		const serialized = JSON.stringify(errorJson);
		expect(serialized).not.toContain(SENSITIVE_ENGINE_DETAIL);
		expect(serialized).not.toContain("Gemini");
	});

	it("preserves EBadRequest message for genuine client errors", async () => {
		const badRequestError = new EBadRequest({
			message: "Insufficient credits",
		});
		const program = Effect.fail(badRequestError) as unknown as Effect.Effect<
			never,
			EBadRequest,
			TAppRuntimeServices
		>;

		let caught: unknown = null;
		try {
			await effectRun(fakeRuntime, program);
		} catch (error) {
			caught = error;
		}

		expect(caught).toBeInstanceOf(ORPCError);
		const orpcError = caught as ORPCError<string, undefined>;
		expect(orpcError.code).toBe("BAD_REQUEST");
		expect(orpcError.message).toBe("Insufficient credits");
	});
});
