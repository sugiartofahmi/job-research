import type { TMe } from "@app/schemas";
import { useSelector } from "@tanstack/solid-store";
import type { Accessor } from "solid-js";
import { sessionStore } from "#/libs/auth/session-store.ts";

export const useSession = (): Accessor<TMe | null> =>
	useSelector(sessionStore, (state) => state.session);
