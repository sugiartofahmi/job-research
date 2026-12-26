export type TSerperResultItem = {
	position: number;
	title: string;
	url: string;
	domain: string;
	snippet: string;
};

export type TSerperSearchInput = {
	query: string;
	location?: string;
	sites?: readonly string[];
	dateRange?: string;
	gl?: string;
	hl?: string;
	numResults?: number;
};

export type TSerperSearchResult = {
	query: string;
	items: readonly TSerperResultItem[];
};

export type TSerperClient = {
	search: (input: TSerperSearchInput) => Promise<TSerperSearchResult>;
};
