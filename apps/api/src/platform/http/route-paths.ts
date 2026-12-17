import { API_BASE_PATH } from "@app/contract";

const OPENAPI_PREFIX = API_BASE_PATH;
const RPC_PREFIX = "/rpc";

export const ROUTE_PREFIX = {
	RPC: RPC_PREFIX,
	OPENAPI: OPENAPI_PREFIX,
	AUTH: `${OPENAPI_PREFIX}/auth`,
} as const;
