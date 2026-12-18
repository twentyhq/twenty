import { type EXA_CATEGORIES } from '../constants/exa-categories.constant';

export type ExaWebSearchInput = {
  query: string;
  category?: (typeof EXA_CATEGORIES)[number];
  numResults?: number;
};

export const EXA_ALL_CATEGORIES = 'all';

// Workflow steps send '' for unset fields, numbers as strings, and need an explicit "all" choice.
export type ExaWebSearchHandlerInput = Omit<
  ExaWebSearchInput,
  'category' | 'numResults'
> & {
  category?: ExaWebSearchInput['category'] | typeof EXA_ALL_CATEGORIES | '';
  numResults?: number | string;
};
