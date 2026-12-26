import { PermissionsProvider } from "@app/components/guard/permissions-provider";
import { PERMISSION } from "@app/permissions";
import {
	APPLICATION_APPLY_TYPE,
	APPLICATION_CV_STATUS,
	APPLICATION_SOURCE,
	APPLICATION_STATUS,
	type TApplication,
} from "@app/schemas";
import { render, screen } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { QueryClient, QueryClientProvider } from "@tanstack/solid-query";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApplicationCvStudio } from "#/routes/_authenticated/applications/_components/application-cv-studio.tsx";

vi.mock("#/libs/orpc/client.ts", () => ({
	orpc: {
		application: {
			key: (): readonly string[] => ["application"],
			updateCv: {
				mutationKey: (): readonly string[] => ["application", "updateCv"],
				mutationOptions: (options: Record<string, unknown>) => ({
					...options,
					mutationFn: vi.fn(),
				}),
			},
			recompileCv: {
				mutationKey: (): readonly string[] => ["application", "recompileCv"],
				mutationOptions: (options: Record<string, unknown>) => ({
					...options,
					mutationFn: vi.fn(),
				}),
			},
			getCvPdf: {
				mutationKey: (): readonly string[] => ["application", "getCvPdf"],
				mutationOptions: (options: Record<string, unknown>) => ({
					...options,
					mutationFn: vi.fn(),
				}),
			},
		},
	},
}));

const makeApplication = (
	overrides: Partial<TApplication> = {},
): TApplication => ({
	id: "11111111-1111-4111-8111-111111111111",
	userId: "user-1",
	jobSearchId: null,
	source: APPLICATION_SOURCE.MANUAL,
	jobUrl: "https://example.com/jobs/1",
	jobTitle: "Backend Engineer",
	companyName: "Acme Corp",
	location: "Remote",
	salaryMin: null,
	salaryMax: null,
	salaryCurrency: null,
	jobSummary: "Build APIs.",
	applyType: APPLICATION_APPLY_TYPE.EMAIL,
	applyUrl: null,
	emailTo: "jobs@example.com",
	emailSubject: "Application",
	emailBody: "Hello",
	status: APPLICATION_STATUS.READY,
	errorMessage: null,
	appliedAt: null,
	version: 1,
	createdAt: "2026-01-01T00:00:00.000Z",
	updatedAt: "2026-01-01T00:00:00.000Z",
	cv: {
		id: "22222222-2222-4222-8222-222222222222",
		applicationId: "11111111-1111-4111-8111-111111111111",
		userId: "user-1",
		templateId: "33333333-3333-4333-8333-333333333333",
		status: APPLICATION_CV_STATUS.READY,
		errorMessage: null,
		texFilePath: null,
		pdfFilePath: null,
		version: 1,
		createdAt: "2026-01-01T00:00:00.000Z",
		updatedAt: "2026-01-01T00:00:00.000Z",
		content: {
			fullName: "Jane Doe",
			headline: "Backend Engineer",
			email: "jane@example.com",
			phone: "+62 812 0000 0000",
			location: "Jakarta",
			links: [],
			summary: "API specialist",
			skills: [],
			experiences: [],
			projects: [],
			education: [],
			awards: [],
			certifications: [],
		},
	},
	...overrides,
});

const createClient = (): QueryClient =>
	new QueryClient({
		defaultOptions: {
			queries: { retry: false, staleTime: Number.POSITIVE_INFINITY },
		},
	});

describe("ApplicationCvStudio", () => {
	let warnSpy: ReturnType<typeof vi.spyOn>;
	let errorSpy: ReturnType<typeof vi.spyOn>;

	beforeEach((): void => {
		warnSpy = vi
			.spyOn(console, "warn")
			.mockImplementation((): void => undefined);
		errorSpy = vi
			.spyOn(console, "error")
			.mockImplementation((): void => undefined);
	});

	afterEach((): void => {
		warnSpy.mockRestore();
		errorSpy.mockRestore();
	});

	it("renders reactive application cv without STRICT_READ_UNTRACKED and reacts to version updates", (): void => {
		const initialApplication = makeApplication();
		const [application, setApplication] = createSignal(initialApplication);
		const queryClient = createClient();

		render(
			(): JSX.Element => (
				<QueryClientProvider client={queryClient}>
					<PermissionsProvider permissions={[PERMISSION.APPLICATION_UPDATE]}>
						<ApplicationCvStudio application={application()} />
					</PermissionsProvider>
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

		const headlineInput = screen.getByLabelText("Headline") as HTMLInputElement;
		expect(headlineInput.value).toBe("Backend Engineer");

		const currentCv = initialApplication.cv;
		const hasCv = !!currentCv;
		if (!hasCv) {
			throw new Error("Expected initial CV to be defined");
		}
		const nextApplication = makeApplication({
			cv: {
				...currentCv,
				version: 2,
				content: {
					...currentCv.content,
					headline: "Principal Systems Engineer",
				},
			},
		});
		setApplication(nextApplication);
		flush();

		expect(headlineInput.value).toBe("Principal Systems Engineer");
	});
});
