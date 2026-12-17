import solid from "@solidjs/vite-plugin";
import { defineConfig } from "vitest/config";

const SOLID_PACKAGES_OF_THE_KIT = [/@kobalte/, /@solid-primitives/];

export default defineConfig({
	resolve: { tsconfigPaths: true },
	plugins: [solid()],
	test: {
		environment: "jsdom",
		server: { deps: { inline: SOLID_PACKAGES_OF_THE_KIT } },
		globals: false,
		setupFiles: ["./src/vitest.setup.ts"],
		include: ["src/**/*.{test,spec}.{ts,tsx}"],
		exclude: ["src/routeTree.gen.ts"],
		coverage: {
			provider: "v8",
			thresholds: { lines: 90, statements: 90, functions: 90, branches: 75 },
			exclude: [
				"src/routes/**",
				"src/main.tsx",
				"src/routeTree.gen.ts",
				"src/libs/orpc/client.ts",
				"src/libs/auth/client.ts",
			],
		},
	},
});
