type UniversalIdentifierByName = Record<
  PropertyKey,
  { universalIdentifier: string }
>;

export type StandardObjectDefinition = {
  universalIdentifier: string;
  morphIds?: Record<PropertyKey, { morphId: string }>;
  fields: UniversalIdentifierByName;
  indexes: UniversalIdentifierByName;
  views?: Record<
    PropertyKey,
    {
      universalIdentifier: string;
      viewFields: UniversalIdentifierByName;
      viewFieldGroups?: UniversalIdentifierByName;
      viewFilters?: UniversalIdentifierByName;
      viewSorts?: UniversalIdentifierByName;
      viewGroups?: UniversalIdentifierByName;
    }
  >;
};
