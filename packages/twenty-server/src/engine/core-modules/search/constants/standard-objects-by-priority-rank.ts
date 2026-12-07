//the higher the number, the higher the priority
export const STANDARD_OBJECTS_BY_PRIORITY_RANK = new Map<string, number>([
  ['person', 5],
  ['company', 4],
  ['opportunity', 3],
  ['note', 2],
  ['task', 1],
]);

export const CUSTOM_OBJECT_PRIORITY_RANK = 4;

export const STANDARD_OBJECTS_RANKED_LAST = new Set(['note', 'task']);
