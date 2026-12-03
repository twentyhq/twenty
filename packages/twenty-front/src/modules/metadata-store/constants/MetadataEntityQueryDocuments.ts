import { FIND_MINIMAL_METADATA } from '@/metadata-store/graphql/queries/findMinimalMetadata';
import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';
import { FIND_MANY_OBJECT_METADATA_ITEMS } from '@/object-metadata/graphql/queries';
import { type DocumentNode } from 'graphql';
import {
  FindAllRecordFormPageLayoutsDocument,
  FindAllRecordPageLayoutsDocument,
  FindManyCommandMenuItemsDocument,
  FindManyFrontComponentsDocument,
  FindManyLogicFunctionsDocument,
  FindManyNavigationMenuItemsDocument,
  FindManyViewsDocument,
} from '~/generated-metadata/graphql';

// The documents whose selection decides the shape of the rows cached for each entity.
export const METADATA_ENTITY_QUERY_DOCUMENTS: Partial<
  Record<MetadataEntityKey, DocumentNode[]>
> = {
  objectMetadataItems: [FIND_MINIMAL_METADATA, FIND_MANY_OBJECT_METADATA_ITEMS],
  fieldMetadataItems: [FIND_MANY_OBJECT_METADATA_ITEMS],
  indexMetadataItems: [FIND_MANY_OBJECT_METADATA_ITEMS],
  views: [FIND_MINIMAL_METADATA, FindManyViewsDocument],
  viewFields: [FindManyViewsDocument],
  viewFilters: [FindManyViewsDocument],
  viewSorts: [FindManyViewsDocument],
  viewGroups: [FindManyViewsDocument],
  viewFilterGroups: [FindManyViewsDocument],
  viewFieldGroups: [FindManyViewsDocument],
  pageLayouts: [
    FindAllRecordPageLayoutsDocument,
    FindAllRecordFormPageLayoutsDocument,
  ],
  pageLayoutTabs: [
    FindAllRecordPageLayoutsDocument,
    FindAllRecordFormPageLayoutsDocument,
  ],
  pageLayoutWidgets: [
    FindAllRecordPageLayoutsDocument,
    FindAllRecordFormPageLayoutsDocument,
  ],
  logicFunctions: [FindManyLogicFunctionsDocument],
  navigationMenuItems: [FindManyNavigationMenuItemsDocument],
  commandMenuItems: [FindManyCommandMenuItemsDocument],
  frontComponents: [FindManyFrontComponentsDocument],
};
