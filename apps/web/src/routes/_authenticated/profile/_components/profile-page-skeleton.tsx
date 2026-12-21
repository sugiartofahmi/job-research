import { Card, CardContent, CardHeader } from "@app/components/ui/card";
import { Skeleton } from "@app/components/ui/skeleton";
import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { RouteSkeleton } from "#/routes/_components/route-skeleton.tsx";

export const ProfilePageSkeleton: Component = (): JSX.Element => (
	<RouteSkeleton>
		<Skeleton class="h-7 w-40" />
		<Card>
			<CardHeader>
				<Skeleton class="h-5 w-44" />
			</CardHeader>
			<CardContent>
				<Skeleton class="h-9 w-full" />
			</CardContent>
		</Card>
		<div class="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
			<Card>
				<CardHeader>
					<Skeleton class="h-5 w-36" />
				</CardHeader>
				<CardContent class="flex flex-col gap-4">
					<div class="grid gap-4 sm:grid-cols-2">
						<Skeleton class="h-9 w-full" />
						<Skeleton class="h-9 w-full" />
						<Skeleton class="h-9 w-full" />
						<Skeleton class="h-9 w-full" />
					</div>
					<Skeleton class="h-24 w-full" />
				</CardContent>
			</Card>
			<Card>
				<CardHeader>
					<Skeleton class="h-5 w-32" />
				</CardHeader>
				<CardContent>
					<Skeleton class="h-96 w-full" />
				</CardContent>
			</Card>
		</div>
	</RouteSkeleton>
);
