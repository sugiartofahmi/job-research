import { PermissionsProvider } from "@app/components/guard/permissions-provider";
import { PERMISSION, permissionsForRole, ROLE } from "@app/permissions";
import type { TCvTemplate, TUserProfile } from "@app/schemas";
import { fireEvent, render, screen } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { QueryClient, QueryClientProvider } from "@tanstack/solid-query";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CvPreviewPanel } from "#/routes/_authenticated/profile/_components/cv-preview-panel.tsx";
import { ProfileCvForm } from "#/routes/_authenticated/profile/_components/profile-cv-form.tsx";

const cvTemplateListQuerySpy = vi.hoisted(() => vi.fn());
const profileUpdateMutateSpy = vi.hoisted(() => vi.fn());
const previewMutateSpy = vi.hoisted(() => vi.fn());

vi.mock("#/libs/orpc/client.ts", () => ({
	orpc: {
		profile: {
			key: (): readonly string[] => ["profile"],
			get: {
				queryKey: (): readonly string[] => ["profile", "get"],
				queryOptions: (options: Record<string, unknown>) => ({
					...options,
					queryFn: vi.fn(),
				}),
			},
			update: {
				mutationKey: (): readonly string[] => ["profile", "update"],
				mutationOptions: (options: Record<string, unknown>) => ({
					...options,
					mutationFn: profileUpdateMutateSpy,
				}),
			},
			parseCv: {
				mutationKey: (): readonly string[] => ["profile", "parseCv"],
				mutationOptions: (options: Record<string, unknown>) => ({
					...options,
					mutationFn: vi.fn(),
				}),
			},
			previewCv: {
				mutationKey: (): readonly string[] => ["profile", "previewCv"],
				mutationOptions: (options: Record<string, unknown>) => ({
					...options,
					mutationFn: previewMutateSpy,
				}),
			},
		},
		credit: {
			key: (): readonly string[] => ["credit"],
		},
		cvTemplate: {
			list: {
				queryKey: (): readonly string[] => ["cvTemplate", "list"],
				queryOptions: (options: Record<string, unknown>) => ({
					...options,
					queryFn: cvTemplateListQuerySpy,
				}),
			},
		},
	},
}));

const makeProfile = (overrides: Partial<TUserProfile> = {}): TUserProfile => ({
	id: "11111111-1111-4111-8111-111111111111",
	userId: "user-1",
	fullName: "Jane Doe",
	headline: "Staff Engineer",
	summary: "Builds distributed systems.",
	location: "Jakarta",
	phone: "+62 812 0000 0000",
	email: "jane@example.com",
	linkedinUrl: "https://linkedin.com/in/janedoe",
	portfolioUrl: "https://janedoe.dev",
	rawCvFileKey: null,
	defaultCvTemplateId: null,
	createdAt: "2026-01-01T00:00:00.000Z",
	updatedAt: "2026-01-01T00:00:00.000Z",
	cvContent: {
		fullName: "Jane Doe",
		headline: "Staff Engineer",
		email: "jane@example.com",
		phone: "+62 812 0000 0000",
		location: "Jakarta",
		links: [],
		summary: "Builds distributed systems.",
		skills: [{ category: "Languages", items: ["TypeScript", "Go"] }],
		experiences: [],
		projects: [],
		education: [],
		awards: [],
		certifications: [],
	},
	...overrides,
});

const ACTIVE_TEMPLATE: TCvTemplate = {
	id: "22222222-2222-4222-8222-222222222222",
	key: "classic",
	name: "Classic ATS",
	description: "Clean layout",
	isActive: true,
	createdAt: "2026-01-01T00:00:00.000Z",
	updatedAt: "2026-01-01T00:00:00.000Z",
};

const createClient = (): QueryClient =>
	new QueryClient({
		defaultOptions: {
			queries: { retry: false, staleTime: Number.POSITIVE_INFINITY },
		},
	});

describe("ProfileCvForm", () => {
	let warnSpy: ReturnType<typeof vi.spyOn>;
	let errorSpy: ReturnType<typeof vi.spyOn>;

	beforeEach((): void => {
		warnSpy = vi
			.spyOn(console, "warn")
			.mockImplementation((): void => undefined);
		errorSpy = vi
			.spyOn(console, "error")
			.mockImplementation((): void => undefined);
		profileUpdateMutateSpy.mockReset();
		cvTemplateListQuerySpy.mockReset();
		previewMutateSpy.mockReset();
	});

	afterEach((): void => {
		warnSpy.mockRestore();
		errorSpy.mockRestore();
	});

	it("renders reactive profile prop without STRICT_READ_UNTRACKED and updates when profile changes", (): void => {
		const initialProfile = makeProfile();
		const [profile, setProfile] = createSignal(initialProfile);
		const queryClient = createClient();

		render(
			(): JSX.Element => (
				<QueryClientProvider client={queryClient}>
					<ProfileCvForm profile={profile()} readOnly={false} />
				</QueryClientProvider>
			),
		);
		flush();

		const warnCalls = warnSpy.mock.calls.flat().map(String);
		const errorCalls = errorSpy.mock.calls.flat().map(String);
		const allLogs = [...warnCalls, ...errorCalls];
		const hasStrictRead = allLogs.some((line) =>
			line.includes("STRICT_READ_UNTRACKED"),
		);
		expect(hasStrictRead).toBe(false);

		const nameInput = screen.getByLabelText("Full Name") as HTMLInputElement;
		expect(nameInput.value).toBe("Jane Doe");

		const updatedProfile = makeProfile({
			fullName: "Ada Lovelace",
			updatedAt: "2026-01-02T00:00:00.000Z",
		});
		setProfile(updatedProfile);
		flush();

		expect(nameInput.value).toBe("Ada Lovelace");
	});

	it("submits edited profile values", async (): Promise<void> => {
		const initialProfile = makeProfile();
		const queryClient = createClient();
		profileUpdateMutateSpy.mockResolvedValue(initialProfile);

		render(
			(): JSX.Element => (
				<QueryClientProvider client={queryClient}>
					<ProfileCvForm profile={initialProfile} readOnly={false} />
				</QueryClientProvider>
			),
		);
		flush();

		const nameInput = screen.getByLabelText("Full Name");
		fireEvent.input(nameInput, { target: { value: "Grace Hopper" } });
		flush();

		const saveButton = screen.getByRole("button", { name: "Save Profile" });
		fireEvent.click(saveButton);

		await vi.waitFor((): void => {
			expect(profileUpdateMutateSpy).toHaveBeenCalledTimes(1);
		});
		const firstCall = profileUpdateMutateSpy.mock.calls[0];
		const sentPayload = firstCall?.[0] as { fullName?: string } | undefined;
		expect(sentPayload?.fullName).toBe("Grace Hopper");
	});
});

describe("CvPreviewPanel", () => {
	beforeEach((): void => {
		cvTemplateListQuerySpy.mockReset();
		previewMutateSpy.mockReset();
	});

	it("does not query cvTemplate.list or suspend when user lacks CV_TEMPLATE_READ", (): void => {
		const userPermissions = permissionsForRole(ROLE.USER);
		const profile = makeProfile();
		const queryClient = createClient();

		render(
			(): JSX.Element => (
				<QueryClientProvider client={queryClient}>
					<PermissionsProvider permissions={userPermissions}>
						<CvPreviewPanel profile={profile} />
					</PermissionsProvider>
				</QueryClientProvider>
			),
		);
		flush();

		expect(cvTemplateListQuerySpy).not.toHaveBeenCalled();
		expect(screen.getByText("CV Preview")).toBeInTheDocument();
		const previewButton = screen.getByRole("button", { name: "Preview CV" });
		expect(previewButton).toBeDisabled();
	});

	it("loads active templates when user has CV_TEMPLATE_READ", async (): Promise<void> => {
		const profile = makeProfile();
		const queryClient = createClient();
		cvTemplateListQuerySpy.mockResolvedValue([ACTIVE_TEMPLATE]);

		render(
			(): JSX.Element => (
				<QueryClientProvider client={queryClient}>
					<PermissionsProvider permissions={[PERMISSION.CV_TEMPLATE_READ]}>
						<CvPreviewPanel profile={profile} />
					</PermissionsProvider>
				</QueryClientProvider>
			),
		);
		flush();

		await vi.waitFor((): void => {
			expect(cvTemplateListQuerySpy).toHaveBeenCalledTimes(1);
		});
		await vi.waitFor((): void => {
			const previewButton = screen.getByRole("button", { name: "Preview CV" });
			expect(previewButton).not.toBeDisabled();
		});
	});
});
