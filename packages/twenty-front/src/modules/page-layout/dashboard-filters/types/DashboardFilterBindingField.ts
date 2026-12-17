import { type PageLayoutFilterBinding } from '~/generated-metadata/graphql';

export type DashboardFilterBindingField = Required<
  Pick<
    PageLayoutFilterBinding,
    'fieldMetadataId' | 'relationTargetFieldMetadataId' | 'subFieldName'
  >
>;
