//the higher the number, the higher the priority
export const STANDARD_OBJECTS_BY_PRIORITY_RANK = new Map<string, number>([
  ['person', 2],
  ['company', 2],
  ['opportunity', 2],
  ['note', 1],
  ['task', 1],
]);

export const CUSTOM_OBJECT_PRIORITY_RANK = 2;
