import { ROLE } from "@app/permissions";
import type { TUserCreateInput } from "@app/schemas";
import { A } from "@mobily/ts-belt";
import { eq } from "drizzle-orm";
import { Effect } from "effect";
import { match, P } from "ts-pattern";
import { runtime } from "#/bootstrap/compose.ts";
import {
	AuthService,
	type TAuthServiceId,
} from "#/auth/infrastructure/auth-service.ts";
import { env } from "#/platform/config/env.ts";
import { DbService, type TDbServiceId } from "#/platform/db/db-service.ts";
import { user } from "#/platform/db/tables/auth.ts";
import { logger } from "#/platform/observability/logger.ts";
import { seedPlanFor, type TSeedPlan } from "#/scripts/seed-plan.ts";

const EXIT_OK = 0;
const EXIT_FAILURE = 1;

const adminUserFor = (password: string): TUserCreateInput => ({
	name: "Admin",
	email: "admin@test.app",
	password,
	role: ROLE.ADMIN,
});

const CREDENTIAL_PROVIDER_ID = "credential";
const SEED_PROVISIONING_METHOD = "seed";

const demoUsersFor = (password: string): readonly TUserCreateInput[] => [
	{ name: "Member", email: "member@test.app", password, role: ROLE.MEMBER },
	{ name: "Viewer", email: "viewer@test.app", password, role: ROLE.VIEWER },
];

const userEnsure = (
	seedUser: TUserCreateInput,
): Effect.Effect<string, never, TDbServiceId | TAuthServiceId> =>
	Effect.gen(function* () {
		const { db } = yield* DbService;
		const { auth } = yield* AuthService;

		const existing = yield* Effect.promise(() =>
			db.select().from(user).where(eq(user.email, seedUser.email)).limit(1),
		);

		return yield* match(existing[0])
			.with(P.nonNullable, (found) => Effect.succeed(found.id))
			.otherwise(() =>
				Effect.promise(async () => {
					const ctx = await auth.$context;
					const created = await ctx.internalAdapter.createUser(
						{
							name: seedUser.name,
							email: seedUser.email,
							emailVerified: true,
							role: seedUser.role,
						},
						{ method: SEED_PROVISIONING_METHOD },
					);
					await ctx.internalAdapter.linkAccount({
						providerId: CREDENTIAL_PROVIDER_ID,
						accountId: created.id,
						userId: created.id,
						password: await ctx.password.hash(seedUser.password),
					});
					return created.id;
				}),
			);
	});

const demoSeed = (
	password: string,
): Effect.Effect<void, never, TDbServiceId | TAuthServiceId> =>
	Effect.forEach(demoUsersFor(password), userEnsure).pipe(Effect.asVoid);

const seedRun = (
	plan: TSeedPlan,
): Effect.Effect<void, never, TDbServiceId | TAuthServiceId> =>
	Effect.gen(function* () {
		const admin = adminUserFor(plan.password);
		yield* userEnsure(admin);

		yield* match(plan.demoData)
			.with(true, () => demoSeed(plan.password))
			.otherwise(() => Effect.void);

		const seeded = match(plan.demoData)
			.with(true, () => [admin, ...demoUsersFor(plan.password)])
			.otherwise(() => [admin]);

		logger.info(
			{
				users: A.map(seeded, (seedUser) => ({
					email: seedUser.email,
					role: seedUser.role,
				})),
				demoData: plan.demoData,
			},
			"seeded users",
		);
	});

await match(seedPlanFor(env))
	.with(P.nullish, (): Promise<void> => {
		logger.error(
			{ env: env.NODE_ENV },
			"seed refused: SEED_PASSWORD is required to seed a production database",
		);
		process.exit(EXIT_FAILURE);
	})
	.otherwise((plan): Promise<void> => runtime.runPromise(seedRun(plan)));

process.exit(EXIT_OK);
