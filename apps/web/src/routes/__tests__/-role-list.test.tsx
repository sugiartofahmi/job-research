import type { JSX } from "@solidjs/web";
import { QueryClient, QueryClientProvider } from "@tanstack/solid-query";
import { render, screen } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";
import { RoleList } from "#/routes/_authenticated/roles/_components/role-list.tsx";

vi.mock("#/routes/_authenticated/roles/_components/role-filters.tsx", () => ({
	RoleFilters: (): JSX.Element => <button type="button">Filters</button>,
}));

const renderList = (): void => {
	render(
		(): JSX.Element => (
			<QueryClientProvider client={new QueryClient()}>
				<RoleList roles={[]} />
			</QueryClientProvider>
		),
	);
};

describe("RoleList", () => {
	it("renders an empty state when there are no roles", (): void => {
		renderList();
		expect(screen.getByText("No roles yet.")).toBeInTheDocument();
	});
});
