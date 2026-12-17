import { Polymorphic } from "@kobalte/core/polymorphic";
import type { JSX, ValidComponent } from "@solidjs/web";
import { cva, type VariantProps } from "class-variance-authority";
import { type Component, omit, Show } from "solid-js";
import type { TPolymorphicProps, TStyledProps } from "../lib/polymorphic.ts";
import { cn } from "../lib/utils.ts";
import { SIDEBAR_STATE, useSidebar } from "./sidebar-context.ts";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip.tsx";

const sidebarMenuButtonVariants = cva(
	"peer/menu-button flex w-full items-center gap-2 overflow-hidden rounded-md p-2 text-left text-sm ring-sidebar-ring outline-hidden transition-[width,height,padding] group-has-data-[sidebar=menu-action]/menu-item:pr-8 group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:p-2! hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 active:bg-sidebar-accent active:text-sidebar-accent-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-[active=true]:bg-sidebar-accent data-[active=true]:font-medium data-[active=true]:text-sidebar-accent-foreground data-expanded:hover:bg-sidebar-accent data-expanded:hover:text-sidebar-accent-foreground [&>span:last-child]:truncate [&>svg]:size-4 [&>svg]:shrink-0",
	{
		variants: {
			variant: {
				default: "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
				outline:
					"bg-background shadow-[0_0_0_1px_var(--sidebar-border)] hover:bg-sidebar-accent hover:text-sidebar-accent-foreground hover:shadow-[0_0_0_1px_var(--sidebar-accent)]",
			},
			size: {
				default: "h-8 text-sm",
				sm: "h-7 text-xs",
				lg: "h-12 text-sm group-data-[collapsible=icon]:p-0!",
			},
		},
		defaultVariants: {
			variant: "default",
			size: "default",
		},
	},
);

type TMenuButtonOwnProps = VariantProps<typeof sidebarMenuButtonVariants> & {
	isActive?: boolean;
};

type TMenuButtonProps = TMenuButtonOwnProps &
	TStyledProps & {
		element?: ValidComponent;
	};

type TSidebarMenuButtonProps = TMenuButtonOwnProps & {
	tooltip?: JSX.Element;
};

const MenuButton: Component<TMenuButtonProps> = (props): JSX.Element => {
	const rest = omit(props, "class", "element", "isActive", "size", "variant");

	return (
		<Polymorphic
			as={props.element ?? "button"}
			data-slot="sidebar-menu-button"
			data-sidebar="menu-button"
			data-size={props.size ?? "default"}
			data-active={props.isActive ? "true" : "false"}
			class={cn(
				sidebarMenuButtonVariants({ variant: props.variant, size: props.size }),
				props.class,
			)}
			{...rest}
		/>
	);
};

export const SidebarMenuButton = <TElement extends ValidComponent = "button">(
	props: TPolymorphicProps<TElement, TSidebarMenuButtonProps>,
): JSX.Element => {
	const rest: TMenuButtonProps = omit(props, "as", "tooltip");
	const sidebar = useSidebar();

	return (
		<Show
			when={props.tooltip}
			fallback={<MenuButton element={props.as} {...rest} />}
		>
			<Tooltip
				placement="right"
				disabled={
					sidebar.state() !== SIDEBAR_STATE.COLLAPSED || sidebar.isMobile()
				}
			>
				<TooltipTrigger as={MenuButton} element={props.as} {...rest} />
				<TooltipContent>{props.tooltip}</TooltipContent>
			</Tooltip>
		</Show>
	);
};
