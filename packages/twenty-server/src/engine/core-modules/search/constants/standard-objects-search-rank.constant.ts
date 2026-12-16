import { type SearchObjectRank } from 'src/engine/core-modules/search/types/search-object-rank.type';

// Higher ranks come first. groupRank sorts before text relevance,
// priorityRank only breaks relevance ties.
export const STANDARD_OBJECTS_SEARCH_RANK = new Map<string, SearchObjectRank>([
  ['person', { groupRank: 1, priorityRank: 5 }],
  ['company', { groupRank: 1, priorityRank: 4 }],
  ['opportunity', { groupRank: 1, priorityRank: 3 }],
  ['note', { groupRank: 0, priorityRank: 2 }],
  ['task', { groupRank: 0, priorityRank: 1 }],
]);

export const CUSTOM_OBJECT_SEARCH_RANK: SearchObjectRank = {
  groupRank: 1,
  priorityRank: 2,
};

export const OTHER_STANDARD_OBJECT_SEARCH_RANK: SearchObjectRank = {
  groupRank: 0,
  priorityRank: 0,
};
