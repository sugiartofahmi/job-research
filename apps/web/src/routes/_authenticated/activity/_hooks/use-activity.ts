import type { TActivityListInput, TActivitySort } from "@app/schemas";
import { D } from "@mobily/ts-belt";
import { getRouteApi } from "@tanstack/solid-router";
import type { Accessor } from "solid-js";
import { orpc } from "#/libs/orpc/client.ts";
import {
	procedureQueryOptions,
	type TProcedureQueryOptions,
	useLoadedData,
} from "#/libs/orpc/procedure-query.ts";
import type { TClientErrors, TClientOutputs } from "#/libs/orpc/types.ts";
import { withInstantRange } from "#/libs/table/day-range.ts";
import type { TListChange } from "#/libs/table/list-patch.ts";

type TActivityOut = TClientOutputs["activity"];
type TActivityErr = TClientErrors["activity"];

const routeApi = getRouteApi("/_authenticated/activity/");

export const activityListOptions = (
	input: TActivityListInput,
): TProcedureQueryOptions<TActivityOut["list"], TActivityErr["list"]> =>
	procedureQueryOptions(orpc.activity.list, input);

export const useActivityList = (): Accessor<TActivityOut["list"]> => {
	const search = routeApi.useSearch();

	return useLoadedData(() => activityListOptions(withInstantRange(search())));
};

export const useActivityListChange = (): TListChange<TActivitySort> => {
	const navigate = routeApi.useNavigate();
	return (patch): void => {
		void navigate({ search: (prev) => D.merge(prev, patch) });
	};
};
