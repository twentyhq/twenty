import { type SearchObjectRank } from 'src/engine/core-modules/search/types/search-object-rank.type';

// weight multiplies relevance, priorityRank (higher first) only breaks score ties
export const STANDARD_OBJECTS_SEARCH_RANK = new Map<string, SearchObjectRank>([
  ['person', { weight: 1, priorityRank: 5 }],
  ['company', { weight: 1, priorityRank: 4 }],
  ['opportunity', { weight: 1, priorityRank: 3 }],
  ['note', { weight: 0.7, priorityRank: 2 }],
  ['task', { weight: 0.7, priorityRank: 1 }],
]);

export const CUSTOM_OBJECT_SEARCH_RANK: SearchObjectRank = {
  weight: 1,
  priorityRank: 4,
};

export const OTHER_STANDARD_OBJECT_SEARCH_RANK: SearchObjectRank = {
  weight: 0.5,
  priorityRank: 0,
};
