import { twoFactorClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/client";

const API_BASE = import.meta.env.DEV
	? window.location.origin
	: import.meta.env.VITE_API_URL || window.location.origin;

export const authClient = createAuthClient({
	baseURL: API_BASE,
	fetchOptions: { credentials: "include" },
	plugins: [twoFactorClient()],
});
