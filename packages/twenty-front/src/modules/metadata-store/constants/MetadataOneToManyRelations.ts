import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';

export const METADATA_ONE_TO_MANY_RELATIONS = {
  objectMetadataItems: {
    views: { childMetadataEntityKey: 'views', foreignKey: 'objectMetadataId' },
  },
  views: {
    viewFields: { childMetadataEntityKey: 'viewFields', foreignKey: 'viewId' },
    viewFilters: {
      childMetadataEntityKey: 'viewFilters',
      foreignKey: 'viewId',
    },
    viewSorts: { childMetadataEntityKey: 'viewSorts', foreignKey: 'viewId' },
    viewGroups: { childMetadataEntityKey: 'viewGroups', foreignKey: 'viewId' },
    viewFilterGroups: {
      childMetadataEntityKey: 'viewFilterGroups',
      foreignKey: 'viewId',
    },
    viewFieldGroups: {
      childMetadataEntityKey: 'viewFieldGroups',
      foreignKey: 'viewId',
    },
  },
} as const satisfies Partial<
  Record<
    MetadataEntityKey,
    Record<
      string,
      { childMetadataEntityKey: MetadataEntityKey; foreignKey: string }
    >
  >
>;
