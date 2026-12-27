export type ReachableApplications =
  | { type: 'all' }
  | { type: 'some'; applicationIds: ReadonlySet<string> };
