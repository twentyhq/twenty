//the higher the number, the higher the priority
export const STANDARD_OBJECTS_BY_PRIORITY_RANK = new Map<string, number>([
  ['person', 5],
  ['company', 4],
  ['opportunity', 3],
  ['note', 2],
  ['task', 1],
]);

export const DEFAULT_OBJECT_PRIORITY_RANK = 4;
