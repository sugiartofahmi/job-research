import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { PageHeaderSkeleton } from "@app/components/skeleton/page-header-skeleton";
import { TableSkeleton } from "@app/components/skeleton/table-skeleton";
import { RouteSkeleton } from "#/routes/_components/route-skeleton.tsx";

type TListPageSkeletonProps = {
	action?: boolean;
	description?: boolean;
	toolbar?: boolean;
	pagination?: boolean;
	columns?: number;
};

export const ListPageSkeleton: Component<TListPageSkeletonProps> = (
	props,
): JSX.Element => (
	<RouteSkeleton>
		<PageHeaderSkeleton action={props.action} description={props.description} />
		<TableSkeleton
			toolbar={props.toolbar}
			pagination={props.pagination}
			columns={props.columns}
		/>
	</RouteSkeleton>
);
