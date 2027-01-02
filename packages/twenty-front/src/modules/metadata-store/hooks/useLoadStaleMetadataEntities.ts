import { useUpdateMetadataStoreDraft } from '@/metadata-store/hooks/useUpdateMetadataStoreDraft';
import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';
import { staleMetadataEntitiesLoadCountState } from '@/metadata-store/states/staleMetadataEntitiesLoadCountState';
import { splitObjectMetadataGqlResponse } from '@/metadata-store/utils/splitObjectMetadataGqlResponse';
import { splitPageLayoutWithRelated } from '@/metadata-store/utils/splitPageLayoutWithRelated';
import { FIND_MANY_OBJECT_METADATA_ITEMS } from '@/object-metadata/graphql/queries';
import { transformPageLayout } from '@/page-layout/utils/transformPageLayout';
import { useApolloClient } from '@apollo/client/react';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';
import {
  FindManyCommandMenuItemsDocument,
  FindAllRecordPageLayoutsDocument,
  FindAllRecordFormPageLayoutsDocument,
  FindManyFrontComponentsDocument,
  FindManyLogicFunctionsDocument,
  FindManyNavigationMenuItemsDocument,
  type ObjectMetadataItemsQuery,
} from '~/generated-metadata/graphql';

const OBJECTS_GROUP_KEYS: MetadataEntityKey[] = [
  'objectMetadataItems',
  'fieldMetadataItems',
  'indexMetadataItems',
];

const PAGE_LAYOUTS_GROUP_KEYS: MetadataEntityKey[] = [
  'pageLayouts',
  'pageLayoutTabs',
  'pageLayoutWidgets',
];

const hasOverlap = (
  staleKeys: MetadataEntityKey[],
  groupKeys: MetadataEntityKey[],
): boolean => staleKeys.some((key) => groupKeys.includes(key));

export const useLoadStaleMetadataEntities = () => {
  const client = useApolloClient();
  const store = useStore();
  const { replaceDraft, applyChanges } = useUpdateMetadataStoreDraft();

  const loadStaleMetadataEntities = useCallback(
    async (staleEntityKeys: MetadataEntityKey[]) => {
      if (staleEntityKeys.length === 0) {
        return;
      }

      store.set(
        staleMetadataEntitiesLoadCountState.atom,
        (loadCount) => loadCount + 1,
      );

      const fetchPromises: Promise<void>[] = [];

      if (hasOverlap(staleEntityKeys, OBJECTS_GROUP_KEYS)) {
        fetchPromises.push(
          client
            .query<ObjectMetadataItemsQuery>({
              query: FIND_MANY_OBJECT_METADATA_ITEMS,
              fetchPolicy: 'network-only',
            })
            .then((result) => {
              const { flatObjects, flatFields, flatIndexes } =
                splitObjectMetadataGqlResponse(result.data);

              replaceDraft('objectMetadataItems', flatObjects);
              replaceDraft('fieldMetadataItems', flatFields);
              replaceDraft('indexMetadataItems', flatIndexes);
              applyChanges();
            }),
        );
      }

      if (hasOverlap(staleEntityKeys, PAGE_LAYOUTS_GROUP_KEYS)) {
        fetchPromises.push(
          Promise.all([
            client.query({
              query: FindAllRecordPageLayoutsDocument,
              fetchPolicy: 'network-only',
            }),
            client.query({
              query: FindAllRecordFormPageLayoutsDocument,
              fetchPolicy: 'network-only',
            }),
          ]).then(([recordPageResult, recordFormResult]) => {
            const allPageLayouts = [
              ...(recordPageResult.data?.getPageLayouts ?? []),
              ...(recordFormResult.data?.getPageLayouts ?? []),
            ];

            const transformed = allPageLayouts.map(transformPageLayout);

            const {
              flatPageLayouts,
              flatPageLayoutTabs,
              flatPageLayoutWidgets,
            } = splitPageLayoutWithRelated(transformed);

            replaceDraft('pageLayouts', flatPageLayouts);
            replaceDraft('pageLayoutTabs', flatPageLayoutTabs);
            replaceDraft('pageLayoutWidgets', flatPageLayoutWidgets);
            applyChanges();
          }),
        );
      }

      if (staleEntityKeys.includes('logicFunctions')) {
        fetchPromises.push(
          client
            .query({
              query: FindManyLogicFunctionsDocument,
              fetchPolicy: 'network-only',
            })
            .then((result) => {
              if (!isDefined(result.data?.findManyLogicFunctions)) {
                return;
              }

              replaceDraft(
                'logicFunctions',
                result.data.findManyLogicFunctions,
              );
              applyChanges();
            }),
        );
      }

      if (staleEntityKeys.includes('navigationMenuItems')) {
        fetchPromises.push(
          client
            .query({
              query: FindManyNavigationMenuItemsDocument,
              fetchPolicy: 'network-only',
            })
            .then((result) => {
              if (!isDefined(result.data?.navigationMenuItems)) {
                return;
              }

              replaceDraft(
                'navigationMenuItems',
                result.data.navigationMenuItems,
              );
              applyChanges();
            }),
        );
      }

      if (staleEntityKeys.includes('commandMenuItems')) {
        fetchPromises.push(
          client
            .query({
              query: FindManyCommandMenuItemsDocument,
              fetchPolicy: 'network-only',
            })
            .then((result) => {
              if (!isDefined(result.data?.commandMenuItems)) {
                return;
              }

              replaceDraft('commandMenuItems', result.data.commandMenuItems);
              applyChanges();
            }),
        );
      }

      if (staleEntityKeys.includes('frontComponents')) {
        fetchPromises.push(
          client
            .query({
              query: FindManyFrontComponentsDocument,
              fetchPolicy: 'network-only',
            })
            .then((result) => {
              if (!isDefined(result.data?.frontComponents)) {
                return;
              }

              replaceDraft('frontComponents', result.data.frontComponents);
              applyChanges();
            }),
        );
      }

      const settledFetches = await Promise.allSettled(fetchPromises);

      store.set(
        staleMetadataEntitiesLoadCountState.atom,
        (loadCount) => loadCount - 1,
      );

      const firstRejectedFetch = settledFetches.find(
        (settledFetch) => settledFetch.status === 'rejected',
      );

      if (isDefined(firstRejectedFetch)) {
        throw firstRejectedFetch.reason;
      }
    },
    [client, store, replaceDraft, applyChanges],
  );

  return { loadStaleMetadataEntities };
};
