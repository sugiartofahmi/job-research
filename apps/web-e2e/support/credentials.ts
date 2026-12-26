import type { TLoginInput } from "@app/schemas";

export const SEED_CREDENTIALS = {
	admin: { email: "admin@test.app", password: "Password123" },
	user: { email: "user@test.app", password: "Password123" },
} as const satisfies Record<string, TLoginInput>;
