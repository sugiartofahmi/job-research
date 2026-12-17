import { Button } from "@app/components/ui/button";
import { ERROR_MESSAGE } from "@app/messages";
import type { JSX } from "@solidjs/web";
import { Link, useRouterState } from "@tanstack/solid-router";
import type { Component } from "solid-js";
import { match } from "ts-pattern";
import { listPathOf } from "#/libs/navigation/list-path.ts";
import {
	ROUTE_ERROR_KIND,
	type TRouteErrorKind,
} from "#/routes/_constants/route-error.ts";
import { useRouteRetry } from "#/routes/_hooks/use-route-retry.ts";

type TRouteErrorActionProps = {
	kind: TRouteErrorKind;
};

const RetryButton: Component<TRouteErrorActionProps> = (props): JSX.Element => {
	const { isRetrying, retry } = useRouteRetry(() => props.kind);

	return (
		<Button onClick={() => retry()} pending={isRetrying()}>
			{isRetrying() ? ERROR_MESSAGE.RETRYING : ERROR_MESSAGE.RETRY}
		</Button>
	);
};

const BackToListButton: Component = (): JSX.Element => {
	const listPath = useRouterState({
		select: (state): string => listPathOf(state.location.pathname),
	});

	return (
		<Button as={Link} to={listPath()}>
			{ERROR_MESSAGE.BACK_TO_LIST}
		</Button>
	);
};

export const RouteErrorAction: Component<TRouteErrorActionProps> = (
	props,
): JSX.Element => (
	<>
		{match(props.kind)
			.with(ROUTE_ERROR_KIND.FORBIDDEN, () => (
				<Button as={Link} to="/">
					{ERROR_MESSAGE.GO_HOME}
				</Button>
			))
			.with(ROUTE_ERROR_KIND.RECORD_MISSING, () => <BackToListButton />)
			.with(ROUTE_ERROR_KIND.UNREACHABLE, ROUTE_ERROR_KIND.UNEXPECTED, () => (
				<RetryButton kind={props.kind} />
			))
			.exhaustive()}
	</>
);
