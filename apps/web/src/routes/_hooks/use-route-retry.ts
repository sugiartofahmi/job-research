import { useRouter } from "@tanstack/solid-router";
import { type Accessor, createSignal } from "solid-js";
import { match } from "ts-pattern";
import { sessionRefresh } from "#/libs/auth/session.ts";
import {
	ROUTE_ERROR_KIND,
	type TRouteErrorKind,
} from "#/routes/_constants/route-error.ts";
import { useRouteLoading } from "#/routes/_hooks/use-route-loading.ts";

type TRouteRetry = {
	isRetrying: Accessor<boolean>;
	retry: () => void;
};

export const useRouteRetry = (kind: Accessor<TRouteErrorKind>): TRouteRetry => {
	const router = useRouter();
	const isRouteLoading = useRouteLoading();
	const [isSessionLoading, setIsSessionLoading] = createSignal(false);

	const sessionRetry = async (): Promise<void> => {
		setIsSessionLoading(true);
		await sessionRefresh();
		setIsSessionLoading(false);
	};

	return {
		isRetrying: (): boolean => isSessionLoading() || isRouteLoading(),
		retry: (): void =>
			void match(kind())
				.with(ROUTE_ERROR_KIND.UNREACHABLE, sessionRetry)
				.otherwise((): Promise<void> => router.invalidate()),
	};
};
