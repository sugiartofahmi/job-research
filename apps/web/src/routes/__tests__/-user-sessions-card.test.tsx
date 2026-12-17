import { USER_MESSAGE } from "@app/messages";
import { render, screen } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { UserSessionsCard } from "#/routes/_authenticated/users/_components/user-sessions-card.tsx";

const USER_ID = "11111111-1111-4111-8111-111111111111";

const sessionsQuery = vi.hoisted(() => ({
	isPending: false,
	isLoading: false,
	isError: false,
	data: [] as readonly unknown[],
}));

const idleMutation = vi.hoisted(() => ({
	isPending: false,
	variables: undefined,
	mutate: (): void => undefined,
}));

vi.mock("#/routes/_authenticated/users/_hooks/use-user-admin.ts", () => ({
	useUserSessions: (): typeof sessionsQuery => sessionsQuery,
	useUserSessionRevoke: (): typeof idleMutation => idleMutation,
	useUserSessionsRevoke: (): typeof idleMutation => idleMutation,
}));

const renderCard = (): void => {
	render((): JSX.Element => <UserSessionsCard userId={USER_ID} />);
};

describe("UserSessionsCard", () => {
	beforeEach((): void => {
		sessionsQuery.isError = false;
	});

	it("says that the sessions could not be loaded, not that there are none", (): void => {
		sessionsQuery.isError = true;
		renderCard();

		expect(
			screen.getByText(USER_MESSAGE.SESSIONS_LOAD_FAILED),
		).toBeInTheDocument();
		expect(
			screen.queryByText(USER_MESSAGE.SESSIONS_EMPTY),
		).not.toBeInTheDocument();
	});

	it("says that the user is not signed in anywhere", (): void => {
		renderCard();

		expect(screen.getByText(USER_MESSAGE.SESSIONS_EMPTY)).toBeInTheDocument();
	});
});
