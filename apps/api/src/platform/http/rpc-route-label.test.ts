import { describe, expect, it } from "vitest";
import {
	RPC_MOUNT_ROUTE,
	rpcRouteLabel,
} from "#/platform/http/rpc-route-label.ts";

const USER_LIST = "/rpc/user/list";
const USER_RESET_PASSWORD = "/rpc/user/resetPassword";
const OPENAPI_ROUTE = "/api/*";

describe("rpcRouteLabel", () => {
	it("labels a known procedure by its own path", (): void => {
		expect(rpcRouteLabel(RPC_MOUNT_ROUTE, USER_LIST)).toBe(USER_LIST);
	});

	it("labels a nested procedure by its full path", (): void => {
		expect(rpcRouteLabel(RPC_MOUNT_ROUTE, USER_RESET_PASSWORD)).toBe(
			USER_RESET_PASSWORD,
		);
	});

	it("keeps the mount wildcard for a path that is not a procedure", (): void => {
		expect(rpcRouteLabel(RPC_MOUNT_ROUTE, "/rpc/user/anything-else")).toBe(
			RPC_MOUNT_ROUTE,
		);
	});

	it("leaves a route outside the rpc mount untouched", (): void => {
		expect(rpcRouteLabel(OPENAPI_ROUTE, USER_LIST)).toBe(OPENAPI_ROUTE);
	});
});
