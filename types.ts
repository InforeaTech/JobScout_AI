

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
}

export interface ResearchResult {
  markdown: string;
  sources: { title: string; url: string }[];
  type: 'company' | 'job' | 'job_search';
}

export interface SearchState {
  query: string;
  isSearching: boolean;
  result: ResearchResult | null;
  error: string | null;
}

export enum ResearchMode {
  COMPANY = 'COMPANY',
  JOB = 'JOB',
  JOB_SEARCH = 'JOB_SEARCH'
}

export type DateFilter = 'any' | 'today' | '3days' | 'week' | 'month';
export type SortFilter = 'relevance' | 'date';

export interface JobFilters {
  datePosted: DateFilter;
  sortBy: SortFilter;
}

export interface Bookmark {
  id: string;
  title: string;
  content: string;
  type: 'company' | 'job' | 'job_search';
  context: string;
  createdAt: number;
}
