import type { TJobSearchOptionItem, TJobSearchOptions } from "@app/schemas";

const DEFAULT_COUNTRY = "id";
const DEFAULT_LANGUAGE = "en";

const COUNTRY_OPTIONS: readonly TJobSearchOptionItem[] = [
	{ code: "id", label: "Indonesia" },
	{ code: "sg", label: "Singapore" },
	{ code: "my", label: "Malaysia" },
	{ code: "us", label: "United States" },
	{ code: "gb", label: "United Kingdom" },
	{ code: "au", label: "Australia" },
	{ code: "jp", label: "Japan" },
	{ code: "de", label: "Germany" },
	{ code: "nl", label: "Netherlands" },
	{ code: "ca", label: "Canada" },
	{ code: "in", label: "India" },
];

const LANGUAGE_OPTIONS: readonly TJobSearchOptionItem[] = [
	{ code: "en", label: "English" },
	{ code: "id", label: "Indonesian" },
	{ code: "ms", label: "Malay" },
	{ code: "ja", label: "Japanese" },
	{ code: "de", label: "German" },
	{ code: "nl", label: "Dutch" },
];

export const jobSearchOptions = (): TJobSearchOptions => ({
	defaultCountry: DEFAULT_COUNTRY,
	defaultLanguage: DEFAULT_LANGUAGE,
	countries: [...COUNTRY_OPTIONS],
	languages: [...LANGUAGE_OPTIONS],
});
