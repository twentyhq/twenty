// Parent ids, per relation name, for which the store holds every child row.
export type FullyLoadedOneToManyRelations = Partial<Record<string, string[]>>;
