import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import { WEB_BASE_PATH } from "@app/contract";
import solid from "@solidjs/vite-plugin";
import { defineConfig, loadEnv } from "vite";

const DEFAULT_API_URL = "http://localhost:3001";
const ALL_ENV_PREFIXES = "";

export default defineConfig(({ mode }) => {
	const fileEnv = loadEnv(mode, process.cwd(), ALL_ENV_PREFIXES);
	const apiUrl =
		process.env.VITE_API_URL || fileEnv.VITE_API_URL || DEFAULT_API_URL;

	return {
		base: `${WEB_BASE_PATH}/`,
		resolve: { tsconfigPaths: true },
		plugins: [
			tailwindcss(),
			tanstackRouter({
				target: "solid",
				autoCodeSplitting: true,
				routesDirectory: "./src/routes",
				generatedRouteTree: "./src/routeTree.gen.ts",
				routeFileIgnorePattern:
					"^(_apis|_components|_data|_hooks|_constants|_stores|_utils)",
			}),
			solid(),
		],
		server: {
			proxy: {
				"/api": { target: apiUrl, changeOrigin: true },
				"/rpc": { target: apiUrl, changeOrigin: true },
			},
		},
	};
});
