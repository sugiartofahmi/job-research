import { Button } from "@app/components/ui/button";
import {
	Card,
	CardContent,
	CardFooter,
	CardHeader,
} from "@app/components/ui/card";
import { CardHeading } from "@app/components/ui/card-heading";
import { Field } from "@app/components/ui/field";
import { Input } from "@app/components/ui/input";
import {
	Select,
	SelectContent,
	SelectTrigger,
	type TSelectOption,
} from "@app/components/ui/select";
import {
	CREDIT_COST,
	type TJobSearch,
	type TJobSearchCreateInput,
	type TJobSearchFilters,
} from "@app/schemas";
import { Search } from "@lucide/solid";
import type { JSX } from "@solidjs/web";
import { type Component, createSignal } from "solid-js";
import {
	useJobSearchCreate,
	useJobSearchOptions,
} from "#/routes/_authenticated/job-search/_hooks/use-job-searches.ts";

const QUERY_FIELD_ID = "job-search-query";
const LOCATION_FIELD_ID = "job-search-location";
const COUNTRY_FIELD_ID = "job-search-country";
const LANGUAGE_FIELD_ID = "job-search-language";
const DATE_RANGE_FIELD_ID = "job-search-date-range";
const ANY_DATE_RANGE = "__any__";
const MAX_QUERY_LENGTH = 300;
const MAX_LOCATION_LENGTH = 150;

const DATE_RANGE_OPTIONS: readonly TSelectOption[] = [
	{ value: ANY_DATE_RANGE, label: "Any time" },
	{ value: "qdr:d", label: "Past 24 hours" },
	{ value: "qdr:w", label: "Past week" },
	{ value: "qdr:m", label: "Past month" },
	{ value: "qdr:y", label: "Past year" },
];

type TJobSearchFormProps = {
	onCreated?: (jobSearch: TJobSearch) => void;
};

export const JobSearchForm: Component<TJobSearchFormProps> = (
	props,
): JSX.Element => {
	const searchOptions = useJobSearchOptions();

	const [query, setQuery] = createSignal("");
	const [location, setLocation] = createSignal("");
	const [country, setCountry] = createSignal("id");
	const [language, setLanguage] = createSignal("en");
	const [dateRange, setDateRange] = createSignal(ANY_DATE_RANGE);
	const [queryError, setQueryError] = createSignal<string | undefined>(
		undefined,
	);
	const [locationError, setLocationError] = createSignal<string | undefined>(
		undefined,
	);

	const countryOptions = (): readonly TSelectOption[] => {
		const currentOptions = searchOptions();
		return currentOptions.countries.map((item) => ({
			value: item.code,
			label: item.label,
		}));
	};

	const languageOptions = (): readonly TSelectOption[] => {
		const currentOptions = searchOptions();
		return currentOptions.languages.map((item) => ({
			value: item.code,
			label: item.label,
		}));
	};

	const resetForm = (): void => {
		const currentOptions = searchOptions();
		setQuery("");
		setLocation("");
		setCountry(currentOptions.defaultCountry);
		setLanguage(currentOptions.defaultLanguage);
		setDateRange(ANY_DATE_RANGE);
		setQueryError(undefined);
		setLocationError(undefined);
	};

	const createMutation = useJobSearchCreate(resetForm);

	const queryErrors = (): readonly { message: string }[] | undefined => {
		const currentError = queryError();
		const hasError = !!currentError;
		if (hasError) {
			return [{ message: currentError }];
		}
		return undefined;
	};

	const locationErrors = (): readonly { message: string }[] | undefined => {
		const currentError = locationError();
		const hasError = !!currentError;
		if (hasError) {
			return [{ message: currentError }];
		}
		return undefined;
	};

	const handleSubmit = async (event: SubmitEvent): Promise<void> => {
		event.preventDefault();

		const rawQuery = query();
		const trimmedQuery = rawQuery.trim();
		const isQueryEmpty = trimmedQuery.length === 0;
		if (isQueryEmpty) {
			setQueryError("Search query is required");
			return;
		}

		const isQueryTooLong = trimmedQuery.length > MAX_QUERY_LENGTH;
		if (isQueryTooLong) {
			setQueryError(
				`Search query must be ${MAX_QUERY_LENGTH} characters or less`,
			);
			return;
		}

		const rawLocation = location();
		const trimmedLocation = rawLocation.trim();
		const isLocationTooLong = trimmedLocation.length > MAX_LOCATION_LENGTH;
		if (isLocationTooLong) {
			setLocationError(
				`Location must be ${MAX_LOCATION_LENGTH} characters or less`,
			);
			return;
		}

		setQueryError(undefined);
		setLocationError(undefined);

		const selectedDateRange = dateRange();
		const hasDateRange = selectedDateRange !== ANY_DATE_RANGE;
		const selectedCountry = country();
		const selectedLanguage = language();

		const filters: TJobSearchFilters = {
			country: selectedCountry,
			language: selectedLanguage,
		};
		if (hasDateRange) {
			filters.dateRange = selectedDateRange;
		}

		const payload: TJobSearchCreateInput = {
			query: trimmedQuery,
			filters,
		};
		const hasLocation = trimmedLocation.length > 0;
		if (hasLocation) {
			payload.location = trimmedLocation;
		}

		try {
			const created = await createMutation.mutate(payload);
			const onCreated = props.onCreated;
			const hasOnCreated = !!onCreated;
			if (hasOnCreated) {
				onCreated(created);
			}
		} catch (error) {
			const isErrorInstance = error instanceof Error;
			const fallbackMessage = "Job search failed";
			const message = isErrorInstance ? error.message : fallbackMessage;
			setQueryError(message);
		}
	};

	const searchCostLabel = (): string => {
		const isPending = createMutation.isPending;
		const creditWord = CREDIT_COST.SEARCH === 1 ? "credit" : "credits";
		if (isPending) {
			return `Searching (${CREDIT_COST.SEARCH} ${creditWord})...`;
		}
		return `Search Jobs (${CREDIT_COST.SEARCH} ${creditWord})`;
	};

	return (
		<form onSubmit={(event) => void handleSubmit(event)}>
			<Card>
				<CardHeader>
					<CardHeading info="Search job postings across job boards and company career pages.">
						New Job Search
					</CardHeading>
				</CardHeader>
				<CardContent class="grid gap-4 sm:grid-cols-2">
					<Field
						id={QUERY_FIELD_ID}
						label="Job Query"
						errors={queryErrors()}
						class="sm:col-span-2"
					>
						{(control): JSX.Element => (
							<Input
								{...control}
								placeholder="e.g. Senior Backend Engineer TypeScript"
								value={query()}
								onInput={(inputEvent) => {
									setQuery(inputEvent.currentTarget.value);
									const hasError = !!queryError();
									if (hasError) {
										setQueryError(undefined);
									}
								}}
							/>
						)}
					</Field>
					<Field
						id={LOCATION_FIELD_ID}
						label="Location (optional)"
						errors={locationErrors()}
					>
						{(control): JSX.Element => (
							<Input
								{...control}
								placeholder="e.g. Jakarta, Indonesia or Remote"
								value={location()}
								onInput={(inputEvent) => {
									setLocation(inputEvent.currentTarget.value);
									const hasError = !!locationError();
									if (hasError) {
										setLocationError(undefined);
									}
								}}
							/>
						)}
					</Field>
					<Field id={COUNTRY_FIELD_ID} label="Country">
						{(control): JSX.Element => (
							<Select
								options={countryOptions()}
								value={country()}
								onChange={(nextValue) => setCountry(nextValue)}
							>
								<SelectTrigger {...control} class="w-full" />
								<SelectContent />
							</Select>
						)}
					</Field>
					<Field id={LANGUAGE_FIELD_ID} label="Language">
						{(control): JSX.Element => (
							<Select
								options={languageOptions()}
								value={language()}
								onChange={(nextValue) => setLanguage(nextValue)}
							>
								<SelectTrigger {...control} class="w-full" />
								<SelectContent />
							</Select>
						)}
					</Field>
					<Field id={DATE_RANGE_FIELD_ID} label="Date Range (optional)">
						{(control): JSX.Element => (
							<Select
								options={DATE_RANGE_OPTIONS}
								value={dateRange()}
								onChange={(nextValue) => setDateRange(nextValue)}
							>
								<SelectTrigger {...control} class="w-full" />
								<SelectContent />
							</Select>
						)}
					</Field>
				</CardContent>
				<CardFooter class="justify-end border-t pt-6">
					<Button type="submit" pending={createMutation.isPending}>
						<Search class="size-4" />
						{searchCostLabel()}
					</Button>
				</CardFooter>
			</Card>
		</form>
	);
};
