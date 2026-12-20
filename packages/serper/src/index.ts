export {
	ALLOWED_URL_PROTOCOLS,
	SERPER_DEFAULT_ENDPOINT,
	SERPER_DEFAULT_NUM_RESULTS,
	SERPER_DEFAULT_TIMEOUT_MS,
	SERPER_ERROR_CODE,
	SITE_QUERY_PREFIX,
	SITE_QUERY_SEPARATOR,
	type TSerperErrorCode,
} from "./constants.ts";
export { SerperError } from "./errors.ts";
export {
	createSerperClient,
	type TSerperClientConfig,
} from "./serper-client.ts";
export type {
	TSerperClient,
	TSerperResultItem,
	TSerperSearchInput,
	TSerperSearchResult,
} from "./types.ts";
export {
	extractDomainFromUrl,
	normalizeUrl,
	type TNormalizedUrlResult,
	tryNormalizeUrl,
} from "./url-normalizer.ts";
