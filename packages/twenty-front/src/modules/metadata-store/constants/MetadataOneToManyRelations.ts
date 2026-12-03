import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';

export const METADATA_ONE_TO_MANY_RELATIONS = {
  views: {
    viewFields: {
      childMetadataEntityKey: 'viewFields',
      foreignKey: 'viewId',
      foreignKeyAggregator: 'viewFieldIds',
    },
    viewFilters: {
      childMetadataEntityKey: 'viewFilters',
      foreignKey: 'viewId',
      foreignKeyAggregator: 'viewFilterIds',
    },
    viewSorts: {
      childMetadataEntityKey: 'viewSorts',
      foreignKey: 'viewId',
      foreignKeyAggregator: 'viewSortIds',
    },
    viewGroups: {
      childMetadataEntityKey: 'viewGroups',
      foreignKey: 'viewId',
      foreignKeyAggregator: 'viewGroupIds',
    },
    viewFilterGroups: {
      childMetadataEntityKey: 'viewFilterGroups',
      foreignKey: 'viewId',
      foreignKeyAggregator: 'viewFilterGroupIds',
    },
    viewFieldGroups: {
      childMetadataEntityKey: 'viewFieldGroups',
      foreignKey: 'viewId',
      foreignKeyAggregator: 'viewFieldGroupIds',
    },
  },
} as const satisfies Partial<
  Record<
    MetadataEntityKey,
    Record<
      string,
      {
        childMetadataEntityKey: MetadataEntityKey;
        foreignKey: string;
        foreignKeyAggregator: string;
      }
    >
  >
>;
