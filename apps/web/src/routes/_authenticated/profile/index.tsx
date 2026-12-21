import { Guard } from "@app/components/guard/guard";
import { usePermissions } from "@app/components/guard/use-permissions";
import { PERMISSION } from "@app/permissions";
import type { JSX } from "@solidjs/web";
import { createFileRoute } from "@tanstack/solid-router";
import { type Component, createMemo, Show } from "solid-js";
import { checkRoutePermissions } from "#/libs/auth/route-guard.ts";
import { PageTitle } from "#/routes/_authenticated/_components/page-title.tsx";
import { CvPdfUploadCard } from "#/routes/_authenticated/profile/_components/cv-pdf-upload-card.tsx";
import { CvPreviewPanel } from "#/routes/_authenticated/profile/_components/cv-preview-panel.tsx";
import { ProfileCvForm } from "#/routes/_authenticated/profile/_components/profile-cv-form.tsx";
import { ProfilePageSkeleton } from "#/routes/_authenticated/profile/_components/profile-page-skeleton.tsx";
import {
	profileGetOptions,
	useProfile,
} from "#/routes/_authenticated/profile/_hooks/use-profile.ts";

const ProfilePage: Component = (): JSX.Element => {
	const profile = useProfile();
	const permissions = usePermissions();
	const updatePermissions = [PERMISSION.PROFILE_UPDATE];
	const canUpdateProfile = createMemo((): boolean =>
		permissions.canAll(updatePermissions),
	);
	const hasRawCv = (): boolean => !!profile().rawCvFileKey;

	return (
		<div class="flex flex-col gap-6">
			<PageTitle info="Manage your master CV profile, import from PDF, and preview templates.">
				Profile & CV
			</PageTitle>
			<Guard permissions={updatePermissions}>
				<CvPdfUploadCard hasRawCv={hasRawCv()} />
			</Guard>
			<div class="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
				<Show when={profile().updatedAt} keyed>
					{(_updatedAt): JSX.Element => (
						<ProfileCvForm profile={profile()} readOnly={!canUpdateProfile()} />
					)}
				</Show>
				<CvPreviewPanel profile={profile()} />
			</div>
		</div>
	);
};

export const Route = createFileRoute("/_authenticated/profile/")({
	beforeLoad: checkRoutePermissions({ permissions: [PERMISSION.PROFILE_READ] }),
	loader: ({ context }) => {
		const queryOptions = profileGetOptions();
		return context.queryClient.ensureQueryData(queryOptions);
	},
	component: ProfilePage,
	pendingComponent: ProfilePageSkeleton,
});
