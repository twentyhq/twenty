import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { SidePanelPages } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { IconUserCircle } from 'twenty-ui/icon';
import { v4 } from 'uuid';

import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { contextStoreTargetedRecordsRuleComponentState } from '@/context-store/states/contextStoreTargetedRecordsRuleComponentState';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { objectPermissionsByObjectMetadataIdSelector } from '@/object-metadata/states/objectPermissionsByObjectMetadataIdSelector';
import { getAvatarImageIdentifierFieldMetadataItem } from '@/object-metadata/utils/getAvatarImageIdentifierFieldMetadataItem';
import { getRecordsFromRecordConnection } from '@/object-record/cache/utils/getRecordsFromRecordConnection';
import { type RecordGqlOperationFindManyResult } from '@/object-record/graphql/types/RecordGqlOperationFindManyResult';
import { useUpsertRecordsInStore } from '@/object-record/record-store/hooks/useUpsertRecordsInStore';
import { generateFindManyRecordsQuery } from '@/object-record/utils/generateFindManyRecordsQuery';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';

export const useOpenChangeRecordAvatarInSidePanel = () => {
  const { t } = useLingui();
  const store = useStore();
  const apolloCoreClient = useApolloCoreClient();
  const { upsertRecordsInStore } = useUpsertRecordsInStore();
  const { navigateSidePanelMenu } = useSidePanelMenu();

  const openChangeRecordAvatarInSidePanel = useCallback(
    async ({
      objectMetadataItemId,
      recordId,
    }: {
      objectMetadataItemId: string;
      recordId: string;
    }) => {
      const objectMetadataItems = store.get(objectMetadataItemsSelector.atom);
      const objectMetadataItem = objectMetadataItems.find(
        ({ id }) => id === objectMetadataItemId,
      );

      if (!isDefined(objectMetadataItem)) {
        return;
      }

      const avatarFieldMetadataItem =
        getAvatarImageIdentifierFieldMetadataItem(objectMetadataItem);

      if (!isDefined(avatarFieldMetadataItem)) {
        return;
      }

      const recordWithAvatarResult =
        await apolloCoreClient.query<RecordGqlOperationFindManyResult>({
          query: generateFindManyRecordsQuery({
            objectMetadataItem,
            objectMetadataItems,
            recordGqlFields: { id: true, [avatarFieldMetadataItem.name]: true },
            shouldIncludeTotalCount: false,
            objectPermissionsByObjectMetadataId: store.get(
              objectPermissionsByObjectMetadataIdSelector.atom,
            ),
          }).query,
          variables: { filter: { id: { eq: recordId } }, limit: 1 },
          fetchPolicy: 'network-only',
        });

      const recordConnection =
        recordWithAvatarResult.data?.[objectMetadataItem.namePlural];

      if (isDefined(recordConnection)) {
        upsertRecordsInStore({
          partialRecords: getRecordsFromRecordConnection({ recordConnection }),
        });
      }

      const pageId = v4();
      const pageContextStoreInstanceKey = { instanceId: pageId };

      store.set(
        contextStoreCurrentObjectMetadataItemIdComponentState.atomFamily(
          pageContextStoreInstanceKey,
        ),
        objectMetadataItemId,
      );
      store.set(
        contextStoreTargetedRecordsRuleComponentState.atomFamily(
          pageContextStoreInstanceKey,
        ),
        { mode: 'selection', selectedRecordIds: [recordId] },
      );

      navigateSidePanelMenu({
        page: SidePanelPages.ChangeRecordAvatar,
        pageTitle: t`Change avatar`,
        pageIcon: IconUserCircle,
        pageId,
      });
    },
    [apolloCoreClient, navigateSidePanelMenu, store, t, upsertRecordsInStore],
  );

  return { openChangeRecordAvatarInSidePanel };
};
