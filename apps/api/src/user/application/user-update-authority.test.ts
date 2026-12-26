import {
	ADMIN_AUTHORITY,
	USER_MANAGER_AUTHORITY,
} from "#/shared/authority-fakes.ts";
import { ROLE } from "@app/permissions";
import { Effect } from "effect";
import { describe, expect, it } from "vitest";
import {
	ACTOR_ID,
	layerBuild,
	mocksBuild,
	NEW_NAME,
	row,
	USER_ID,
} from "#/user/application/user-update-fakes.test-support.ts";
import { EForbidden } from "#/shared/errors.ts";
import { userUpdate } from "#/user/application/user-update.ts";

describe("userUpdate authority", () => {
	it("refuses to let the actor change their own role", async (): Promise<void> => {
		const mocks = mocksBuild(row, null);

		const error = await Effect.runPromise(
			userUpdate(
				{ id: ACTOR_ID, role: ROLE.USER },
				ACTOR_ID,
				ADMIN_AUTHORITY,
			).pipe(Effect.provide(layerBuild(mocks)), Effect.flip),
		);

		expect(error).toBeInstanceOf(EForbidden);
		expect(mocks.update).not.toHaveBeenCalled();
	});

	it("refuses to give a role beyond the actor's own", async (): Promise<void> => {
		const mocks = mocksBuild(row, null);

		const error = await Effect.runPromise(
			userUpdate(
				{ id: USER_ID, role: ROLE.ADMIN },
				ACTOR_ID,
				USER_MANAGER_AUTHORITY,
			).pipe(Effect.provide(layerBuild(mocks)), Effect.flip),
		);

		expect(error).toBeInstanceOf(EForbidden);
		expect(mocks.update).not.toHaveBeenCalled();
	});

	it("refuses to change someone whose role is beyond the actor's own", async (): Promise<void> => {
		const mocks = mocksBuild(row, null, { ...row, role: ROLE.ADMIN });

		const error = await Effect.runPromise(
			userUpdate(
				{ id: USER_ID, name: NEW_NAME },
				ACTOR_ID,
				USER_MANAGER_AUTHORITY,
			).pipe(Effect.provide(layerBuild(mocks)), Effect.flip),
		);

		expect(error).toBeInstanceOf(EForbidden);
		expect(mocks.update).not.toHaveBeenCalled();
	});

	it("lets an admin promote someone to admin", async (): Promise<void> => {
		const mocks = mocksBuild({ ...row, role: ROLE.ADMIN }, null);

		await Effect.runPromise(
			userUpdate(
				{ id: USER_ID, role: ROLE.ADMIN },
				ACTOR_ID,
				ADMIN_AUTHORITY,
			).pipe(Effect.provide(layerBuild(mocks))),
		);

		expect(mocks.update).toHaveBeenCalled();
	});
});
