export const createFormulaLookupAliasAllocator = (): {
  getLookupAlias: (relationFieldName: string) => string;
  getLookups: () => { alias: string; relationFieldName: string }[];
} => {
  const lookupAliasByRelationFieldName = new Map<string, string>();

  return {
    getLookupAlias: (relationFieldName) => {
      const lookupAlias =
        lookupAliasByRelationFieldName.get(relationFieldName) ??
        `lookup${lookupAliasByRelationFieldName.size}`;

      lookupAliasByRelationFieldName.set(relationFieldName, lookupAlias);

      return lookupAlias;
    },
    getLookups: () =>
      [...lookupAliasByRelationFieldName].map(([relationFieldName, alias]) => ({
        alias,
        relationFieldName,
      })),
  };
};
