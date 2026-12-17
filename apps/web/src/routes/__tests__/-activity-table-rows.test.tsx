import type { JSX } from "@solidjs/web";
import {
	ACTIVITY_ACTION,
	ACTIVITY_DETAIL,
	ACTIVITY_RESOURCE_TYPE,
} from "@app/activity";
import { formatDateTime, NOT_SET } from "@app/format";
import { ACTIVITY_ACTION_LABEL, ACTIVITY_ENTITY_LABEL } from "@app/messages";
import { ACTIVITY_SORT, SORT_DIRECTION, type TActivity } from "@app/schemas";
import { render, screen } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";
import { ActivityTable } from "#/routes/_authenticated/activity/_components/activity-table.tsx";

const CREATED_AT = "2026-01-02T03:04:00.000Z";
const ACTOR_EMAIL = "admin@test.app";
const ROLE_ID = "role-1";

vi.mock(
	"#/routes/_authenticated/activity/_components/activity-filters.tsx",
	() => ({
		ActivityFilters: (): JSX.Element => (
			<fieldset aria-label="Activity filters" />
		),
	}),
);

const entries: readonly TActivity[] = [
	{
		id: "11111111-1111-4111-8111-111111111111",
		actorId: "22222222-2222-4222-8222-222222222222",
		actorEmail: ACTOR_EMAIL,
		action: ACTIVITY_ACTION.ROLE_CREATE,
		resourceType: ACTIVITY_RESOURCE_TYPE.ROLE,
		resourceId: ROLE_ID,
		metadata: null,
		createdAt: CREATED_AT,
	},
	{
		id: "33333333-3333-4333-8333-333333333333",
		actorId: null,
		actorEmail: null,
		action: ACTIVITY_ACTION.USER_UPDATE,
		resourceType: ACTIVITY_RESOURCE_TYPE.USER,
		resourceId: "user-1",
		metadata: { [ACTIVITY_DETAIL.ROLE]: "member" },
		createdAt: CREATED_AT,
	},
];

const renderRows = (): void => {
	render(
		(): JSX.Element => (
			<ActivityTable
				list={{ items: entries, total: entries.length, page: 1, pageSize: 20 }}
				sortBy={ACTIVITY_SORT.CREATED_AT}
				sortDir={SORT_DIRECTION.DESC}
				onChange={() => undefined}
			/>
		),
	);
};

describe("ActivityTable with rows", () => {
	it("renders the actor, the action label and the entity of each entry", (): void => {
		renderRows();

		const first = screen.getByRole("row", { name: new RegExp(ACTOR_EMAIL) });
		expect(first).toHaveTextContent(
			ACTIVITY_ACTION_LABEL[ACTIVITY_ACTION.ROLE_CREATE],
		);
		expect(first).toHaveTextContent(
			ACTIVITY_ENTITY_LABEL[ACTIVITY_RESOURCE_TYPE.ROLE],
		);
		expect(first).toHaveTextContent(ROLE_ID);
		expect(screen.queryByText("No activity yet.")).not.toBeInTheDocument();
	});

	it("shows a dash when the actor is gone and when there are no details", (): void => {
		renderRows();

		const first = screen.getByRole("row", { name: new RegExp(ACTOR_EMAIL) });
		const second = screen.getByRole("row", {
			name: new RegExp(ACTIVITY_ACTION_LABEL[ACTIVITY_ACTION.USER_UPDATE]),
		});
		expect(first).toHaveTextContent(NOT_SET);
		expect(second).toHaveTextContent(NOT_SET);
	});

	it("spells the details out with a readable label", async (): Promise<void> => {
		renderRows();

		await vi.waitFor((): void => {
			expect(screen.getByText("Role: member")).toBeVisible();
		});
	});

	it("formats the time of each entry", (): void => {
		renderRows();

		expect(screen.getAllByText(formatDateTime(CREATED_AT))).toHaveLength(
			entries.length,
		);
	});
});
