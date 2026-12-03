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
      fullyLoadedKey: 'viewFieldsFullyLoaded',
    },
    viewFilters: {
      childMetadataEntityKey: 'viewFilters',
      foreignKey: 'viewId',
      fullyLoadedKey: 'viewFiltersFullyLoaded',
    },
    viewSorts: {
      childMetadataEntityKey: 'viewSorts',
      foreignKey: 'viewId',
      fullyLoadedKey: 'viewSortsFullyLoaded',
    },
    viewGroups: {
      childMetadataEntityKey: 'viewGroups',
      foreignKey: 'viewId',
      fullyLoadedKey: 'viewGroupsFullyLoaded',
    },
    viewFilterGroups: {
      childMetadataEntityKey: 'viewFilterGroups',
      foreignKey: 'viewId',
      fullyLoadedKey: 'viewFilterGroupsFullyLoaded',
    },
    viewFieldGroups: {
      childMetadataEntityKey: 'viewFieldGroups',
      foreignKey: 'viewId',
      fullyLoadedKey: 'viewFieldGroupsFullyLoaded',
    },
  },
} as const satisfies Partial<
  Record<MetadataEntityKey, Record<string, MetadataOneToManyRelation>>
>;
