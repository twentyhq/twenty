export type FilterFacetOption = {
  label: string;
  value: string;
};

export type FilterFacet = {
  key: string;
  label: string;
  options: readonly FilterFacetOption[];
  selected: ReadonlySet<string>;
};

export type FilterToggleTarget = {
  facetKey: string;
  value: string;
};
