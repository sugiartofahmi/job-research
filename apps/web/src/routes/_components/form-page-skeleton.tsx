import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { PageHeaderSkeleton } from "@app/components/skeleton/page-header-skeleton";
import { RouteSkeleton } from "#/routes/_components/route-skeleton.tsx";

type TFormPageSkeletonProps = {
	children: JSX.Element;
};

export const FormPageSkeleton: Component<TFormPageSkeletonProps> = (
	props,
): JSX.Element => (
	<RouteSkeleton>
		<PageHeaderSkeleton breadcrumb action />
		{props.children}
	</RouteSkeleton>
);
