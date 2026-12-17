import type { JSX } from "@solidjs/web";
import { type Component, Show } from "solid-js";
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from "@app/components/ui/breadcrumb";
import { Stagger, StaggerItem } from "@app/components/motion/stagger";
import { Button } from "@app/components/ui/button";
import { Link, type LinkProps } from "@tanstack/solid-router";
import { ArrowLeft } from "@lucide/solid";
import { PageTitle } from "#/routes/_authenticated/_components/page-title.tsx";

type TFormPageProps = {
	parentLabel: string;
	parentTo: LinkProps["to"];
	backLabel?: string;
	title: string;
	description?: string;
	meta?: JSX.Element;
	children: JSX.Element;
};

export const FormPage: Component<TFormPageProps> = (props): JSX.Element => (
	<Stagger class="flex w-full flex-col gap-6">
		<StaggerItem>
			<Breadcrumb>
				<BreadcrumbList>
					<BreadcrumbItem>
						<BreadcrumbLink as={Link} to={props.parentTo}>
							{props.parentLabel}
						</BreadcrumbLink>
					</BreadcrumbItem>
					<BreadcrumbSeparator />
					<BreadcrumbItem>
						<BreadcrumbPage>{props.title}</BreadcrumbPage>
					</BreadcrumbItem>
				</BreadcrumbList>
			</Breadcrumb>
		</StaggerItem>
		<StaggerItem class="flex flex-col gap-2">
			<div class="flex items-start justify-between gap-4">
				<PageTitle info={props.description} class="text-2xl tracking-tight">
					{props.title}
				</PageTitle>
				<Show when={props.backLabel}>
					<Button
						as={Link}
						to={props.parentTo}
						variant="ghost"
						size="sm"
						class="group/back"
					>
						<ArrowLeft class="transition-transform group-hover/back:-translate-x-0.5" />
						{props.backLabel}
					</Button>
				</Show>
			</div>
			{props.meta}
		</StaggerItem>
		<StaggerItem>{props.children}</StaggerItem>
	</Stagger>
);
