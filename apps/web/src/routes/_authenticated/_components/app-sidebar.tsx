import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@app/components/ui/dropdown-menu";
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarHeader,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarRail,
} from "@app/components/ui/sidebar";
import { Link } from "@tanstack/solid-router";
import {
	ChevronsUpDown,
	CircleUser,
	Command,
	LogOut,
	Moon,
} from "@lucide/solid";
import { useSession } from "#/libs/auth/use-session.ts";
import { ConfirmDialog } from "#/routes/_authenticated/_components/confirm-dialog.tsx";
import { useSignOutConfirm } from "#/routes/_authenticated/_hooks/use-sign-out-confirm.ts";
import { useTheme } from "#/routes/_authenticated/_hooks/use-theme.ts";
import { Switch } from "@app/components/ui/switch";
import { APP_MESSAGE, AUTH_MESSAGE, NAV_MESSAGE } from "@app/messages";
import { BrandMark } from "#/routes/_components/brand-mark.tsx";
import { AppSidebarNav } from "#/routes/_authenticated/_components/app-sidebar-nav.tsx";

export const AppSidebar: Component = (): JSX.Element => {
	const session = useSession();
	const signOutConfirm = useSignOutConfirm();
	const theme = useTheme();

	return (
		<Sidebar collapsible="icon">
			<SidebarHeader>
				<SidebarMenu>
					<SidebarMenuItem>
						<SidebarMenuButton as={Link} to="/dashboard" size="lg">
							<BrandMark class="size-8!" />
							<div class="grid flex-1 text-left text-sm leading-tight">
								<span class="truncate font-medium">{APP_MESSAGE.NAME}</span>
							</div>
						</SidebarMenuButton>
					</SidebarMenuItem>
				</SidebarMenu>
			</SidebarHeader>
			<SidebarContent>
				<AppSidebarNav />
			</SidebarContent>
			<SidebarFooter>
				<SidebarMenu>
					<SidebarMenuItem>
						<DropdownMenu placement="top">
							<DropdownMenuTrigger as={SidebarMenuButton} size="lg">
								<div class="bg-sidebar-accent text-sidebar-accent-foreground flex aspect-square size-8 items-center justify-center rounded-lg">
									<Command class="size-4" />
								</div>
								<div class="grid flex-1 text-left text-sm leading-tight">
									<span class="truncate text-xs text-muted-foreground">
										{session()?.user.email}
									</span>
								</div>
								<ChevronsUpDown class="ml-auto size-4" />
							</DropdownMenuTrigger>
							<DropdownMenuContent class="w-(--kb-popper-anchor-width)">
								<DropdownMenuItem as={Link} to="/account">
									<CircleUser />
									{NAV_MESSAGE.ACCOUNT}
								</DropdownMenuItem>
								<DropdownMenuSeparator />
								<DropdownMenuItem
									closeOnSelect={false}
									onSelect={() => theme.toggle()}
								>
									<Moon />
									{APP_MESSAGE.DARK_MODE}
									<Switch
										checked={theme.isDark()}
										tabindex={-1}
										class="pointer-events-none ml-auto"
									/>
								</DropdownMenuItem>
								<DropdownMenuItem onSelect={() => signOutConfirm.request()}>
									<LogOut />
									{NAV_MESSAGE.SIGN_OUT}
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
						<ConfirmDialog
							open={signOutConfirm.open()}
							title={AUTH_MESSAGE.SIGN_OUT_CONFIRM_TITLE}
							description={AUTH_MESSAGE.SIGN_OUT_CONFIRM_DESCRIPTION}
							confirmLabel={NAV_MESSAGE.SIGN_OUT}
							destructive
							onOpenChange={signOutConfirm.onOpenChange}
							onConfirm={signOutConfirm.onConfirm}
						/>
					</SidebarMenuItem>
				</SidebarMenu>
			</SidebarFooter>
			<SidebarRail />
		</Sidebar>
	);
};
