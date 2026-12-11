import { PageLayoutFilterType } from '~/generated-metadata/graphql';

// Relation filters need a target object picker and chip, which the front does not have yet.
export const EDITABLE_DASHBOARD_FILTER_TYPES: PageLayoutFilterType[] = [
  PageLayoutFilterType.DATE,
  PageLayoutFilterType.SELECT,
];
