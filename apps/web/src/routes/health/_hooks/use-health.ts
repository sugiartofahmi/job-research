import { APP_VERSION } from "@app/version";
import { HEALTH_STATUS } from "@app/schemas";
import { useQuery } from "@tanstack/solid-query";
import type { Accessor } from "solid-js";
import { match } from "ts-pattern";
import { orpc } from "#/libs/orpc/client.ts";
import {
	HEALTH_VIEW_STATUS,
	type THealthViewStatus,
} from "#/routes/health/_constants/status.ts";

export type THealthState = {
	status: THealthViewStatus;
	webVersion: string;
	apiVersion: string | null;
};

const healthState = (
	status: THealthViewStatus,
	apiVersion: string | null,
): THealthState => ({ status, webVersion: APP_VERSION, apiVersion });

export const useHealth = (): Accessor<THealthState> => {
	const query = useQuery(() =>
		orpc.health.check.queryOptions({ queryKey: orpc.health.check.key() }),
	);

	return (): THealthState =>
		match({ pending: query.isPending, failed: query.isError })
			.with(
				{ pending: true },
				(): THealthState => healthState(HEALTH_VIEW_STATUS.CHECKING, null),
			)
			.with(
				{ failed: true },
				(): THealthState => healthState(HEALTH_VIEW_STATUS.DEGRADED, null),
			)
			.otherwise(
				(): THealthState =>
					healthState(
						query.data?.status === HEALTH_STATUS.OK
							? HEALTH_VIEW_STATUS.OK
							: HEALTH_VIEW_STATUS.DEGRADED,
						query.data?.version ?? null,
					),
			);
};
