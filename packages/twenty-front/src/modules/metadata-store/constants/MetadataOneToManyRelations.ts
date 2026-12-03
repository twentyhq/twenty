import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';
import { type MetadataOneToManyRelation } from '@/metadata-store/types/MetadataOneToManyRelation';

export const METADATA_ONE_TO_MANY_RELATIONS = {
  objectMetadataItems: {
    views: { childMetadataEntityKey: 'views', foreignKey: 'objectMetadataId' },
  },
  views: {
    viewFields: {
      childMetadataEntityKey: 'viewFields',
      foreignKey: 'viewId',
      childIdsKey: 'viewFieldIds',
    },
    viewFilters: {
      childMetadataEntityKey: 'viewFilters',
      foreignKey: 'viewId',
      childIdsKey: 'viewFilterIds',
    },
    viewSorts: {
      childMetadataEntityKey: 'viewSorts',
      foreignKey: 'viewId',
      childIdsKey: 'viewSortIds',
    },
    viewGroups: {
      childMetadataEntityKey: 'viewGroups',
      foreignKey: 'viewId',
      childIdsKey: 'viewGroupIds',
    },
    viewFilterGroups: {
      childMetadataEntityKey: 'viewFilterGroups',
      foreignKey: 'viewId',
      childIdsKey: 'viewFilterGroupIds',
    },
    viewFieldGroups: {
      childMetadataEntityKey: 'viewFieldGroups',
      foreignKey: 'viewId',
      childIdsKey: 'viewFieldGroupIds',
    },
  },
} as const satisfies Partial<
  Record<MetadataEntityKey, Record<string, MetadataOneToManyRelation>>
>;
