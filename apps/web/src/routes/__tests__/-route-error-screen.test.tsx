import type { JSX } from "@solidjs/web";
import { ERROR_MESSAGE } from "@app/messages";
import { ORPCError } from "@orpc/client";
import { fireEvent, render, screen } from "@solidjs/testing-library";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EForbidden } from "#/libs/auth/forbidden.ts";
import { EServerUnreachable } from "#/libs/auth/server-unreachable.ts";
import { ORPC_ERROR_CODE } from "#/libs/orpc/record-not-found.ts";
import { RouteErrorScreen } from "#/routes/_components/route-error-screen.tsx";

const DETAIL_PATH = "/users/abc/edit";
const LIST_PATH = "/users";

type TLinkProps = { to: string; children: JSX.Element };
type TRouterState = {
	location: { pathname: string };
	isLoading: boolean;
};

const spies = vi.hoisted(() => ({
	invalidate: vi.fn(async (): Promise<void> => undefined),
	sessionRefresh: vi.fn(async (): Promise<void> => undefined),
}));

vi.mock("#/libs/auth/session.ts", () => ({
	sessionRefresh: spies.sessionRefresh,
}));

vi.mock("@tanstack/solid-router", () => ({
	Link: (props: TLinkProps): JSX.Element => (
		<a href={props.to}>{props.children}</a>
	),
	useRouter: (): { invalidate: () => Promise<void> } => ({
		invalidate: spies.invalidate,
	}),
	useRouterState:
		<TSelected,>(options: {
			select: (state: TRouterState) => TSelected;
		}): (() => TSelected) =>
		(): TSelected =>
			options.select({ location: { pathname: DETAIL_PATH }, isLoading: false }),
}));

const renderFor = (error: Error): void => {
	render(
		(): JSX.Element => (
			<RouteErrorScreen error={error} reset={(): void => undefined} />
		),
	);
};

const retryPress = (): boolean =>
	fireEvent.click(screen.getByRole("button", { name: ERROR_MESSAGE.RETRY }));

describe("RouteErrorScreen", () => {
	beforeEach((): void => {
		vi.clearAllMocks();
	});

	it("asks for the session again when the server was unreachable", (): void => {
		renderFor(new EServerUnreachable());
		retryPress();

		expect(spies.sessionRefresh).toHaveBeenCalledOnce();
	});

	it("loads the route again after any other failure", (): void => {
		renderFor(new Error(ERROR_MESSAGE.UNEXPECTED_TITLE));
		retryPress();

		expect(spies.invalidate).toHaveBeenCalledOnce();
		expect(spies.sessionRefresh).not.toHaveBeenCalled();
	});

	it("explains a missing record and links back to its list", (): void => {
		renderFor(new ORPCError(ORPC_ERROR_CODE.NOT_FOUND));

		expect(
			screen.getByRole("heading", {
				name: ERROR_MESSAGE.RECORD_NOT_FOUND_TITLE,
			}),
		).toBeInTheDocument();
		expect(
			screen.getByRole("link", { name: ERROR_MESSAGE.BACK_TO_LIST }),
		).toHaveAttribute("href", LIST_PATH);
	});

	it("sends a forbidden viewer home", (): void => {
		renderFor(new EForbidden());

		expect(
			screen.getByRole("heading", { name: ERROR_MESSAGE.FORBIDDEN_TITLE }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("link", { name: ERROR_MESSAGE.GO_HOME }),
		).toBeInTheDocument();
	});

	it("offers a retry for anything else", (): void => {
		renderFor(new Error(ERROR_MESSAGE.UNEXPECTED_TITLE));

		expect(
			screen.getByRole("heading", { name: ERROR_MESSAGE.UNEXPECTED_TITLE }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("button", { name: ERROR_MESSAGE.RETRY }),
		).toBeInTheDocument();
	});
});
