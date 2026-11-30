import { VIEW_CHILD_METADATA_ENTITY_KEYS } from '@/metadata-store/constants/ViewChildMetadataEntityKeys';
import { VIEWS_BY_OBJECT_METADATA_ID_SCOPE } from '@/metadata-store/constants/ViewsByObjectMetadataIdScope';
import { useUpdateMetadataStoreDraft } from '@/metadata-store/hooks/useUpdateMetadataStoreDraft';
import { useCallback } from 'react';

export const useUpdateViewsCompleteness = () => {
  const { updateCompleteScopeValues } = useUpdateMetadataStoreDraft();

  const markObjectViewsAsComplete = useCallback(
    ({
      objectMetadataId,
      viewIds,
    }: {
      objectMetadataId: string;
      viewIds: string[];
    }) => {
      updateCompleteScopeValues({
        scope: VIEWS_BY_OBJECT_METADATA_ID_SCOPE,
        update: (completeObjectMetadataIds) => [
          ...new Set([...completeObjectMetadataIds, objectMetadataId]),
        ],
      });

      for (const metadataEntityKey of VIEW_CHILD_METADATA_ENTITY_KEYS) {
        updateCompleteScopeValues({
          scope: { metadataEntityKey, field: 'viewId' },
          update: (completeViewIds) => [
            ...new Set([...completeViewIds, ...viewIds]),
          ],
        });
      }
    },
    [updateCompleteScopeValues],
  );

  const keepViewsCompletenessWithin = useCallback(
    ({
      objectMetadataIds,
      viewIds,
    }: {
      objectMetadataIds: Set<string>;
      viewIds: Set<string>;
    }) => {
      updateCompleteScopeValues({
        scope: VIEWS_BY_OBJECT_METADATA_ID_SCOPE,
        update: (completeObjectMetadataIds) =>
          completeObjectMetadataIds.filter((objectMetadataId) =>
            objectMetadataIds.has(objectMetadataId),
          ),
      });

      for (const metadataEntityKey of VIEW_CHILD_METADATA_ENTITY_KEYS) {
        updateCompleteScopeValues({
          scope: { metadataEntityKey, field: 'viewId' },
          update: (completeViewIds) =>
            completeViewIds.filter((viewId) => viewIds.has(viewId)),
        });
      }
    },
    [updateCompleteScopeValues],
  );

  return { markObjectViewsAsComplete, keepViewsCompletenessWithin };
};
