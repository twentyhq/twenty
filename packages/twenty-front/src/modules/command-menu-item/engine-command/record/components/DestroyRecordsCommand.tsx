import { HeadlessConfirmationModalEngineCommandEffect } from '@/command-menu-item/engine-command/components/HeadlessConfirmationModalEngineCommandEffect';
import { useHeadlessCommandContextApi } from '@/command-menu-item/engine-command/hooks/useHeadlessCommandContextApi';
import { DEFAULT_QUERY_PAGE_SIZE } from '@/object-record/constants/DefaultQueryPageSize';
import { useIncrementalDestroyManyRecords } from '@/object-record/hooks/useIncrementalDestroyManyRecords';
import { useRemoveSelectedRecordsFromRecordBoard } from '@/object-record/record-board/hooks/useRemoveSelectedRecordsFromRecordBoard';
import { PLACEHOLDER_RECORD_INDEX_ID } from '@/object-record/record-index/constants/PlaceholderRecordIndexId';
import { useResetRecordSelection } from '@/object-record/record-selection/hooks/useResetRecordSelection';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { isSplitViewOpenSelector } from '@/pane-page/states/selectors/isSplitViewOpenSelector';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import {
  AppPath,
  StandardObjectNameSingular,
  type RecordGqlOperationFilter,
} from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import { useNavigateApp } from '~/hooks/useNavigateApp';
import { isMatchingPathname } from '~/utils/isMatchingPathname';
import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { useContext } from 'react';

export const DestroyRecordsCommand = () => {
  const { t } = useLingui();
  const {
    recordIndexId,
    objectMetadataItem,
    selectedRecords,
    graphqlFilter,
    isInSidePanel,
  } = useHeadlessCommandContextApi();

  if (!isDefined(objectMetadataItem)) {
    throw new Error(
      doNotTranslate('Object metadata is required to destroy records'),
    );
  }

  const isSingleRecord = selectedRecords.length === 1;

  const navigateApp = useNavigateApp();
  const pane = useContext(PaneContext);
  const store = useStore();
  const { closeSidePanelMenu } = useSidePanelMenu();

  const { resetRecordSelection } = useResetRecordSelection(
    recordIndexId ?? PLACEHOLDER_RECORD_INDEX_ID,
  );
  const { removeSelectedRecordsFromRecordBoard } =
    useRemoveSelectedRecordsFromRecordBoard(
      recordIndexId ?? PLACEHOLDER_RECORD_INDEX_ID,
    );

  const noMatchFilter: RecordGqlOperationFilter = { id: { in: [] } };

  const deletedAtFilter: RecordGqlOperationFilter = {
    deletedAt: { is: 'NOT_NULL' },
  };

  const combinedFilter: RecordGqlOperationFilter = {
    ...(graphqlFilter ?? noMatchFilter),
    ...deletedAtFilter,
  };

  const { incrementalDestroyManyRecords } = useIncrementalDestroyManyRecords({
    objectNameSingular: objectMetadataItem.nameSingular,
    filter: combinedFilter,
    pageSize: DEFAULT_QUERY_PAGE_SIZE,
    delayInMsBetweenMutations: 50,
  });

  const handleExecute = async () => {
    if (isDefined(recordIndexId)) {
      removeSelectedRecordsFromRecordBoard();
      resetRecordSelection();
    }

    if (!isDefined(graphqlFilter)) {
      throw new Error(t`Cannot destroy records without a valid filter`);
    }

    if (!isSingleRecord || isInSidePanel) {
      closeSidePanelMenu();
    }

    await incrementalDestroyManyRecords();

    // The chat page moves on to another chat by itself once its chat is gone
    if (
      !isSingleRecord ||
      isInSidePanel ||
      objectMetadataItem.nameSingular ===
        StandardObjectNameSingular.AgentChatThread
    ) {
      return;
    }

    const recordIndexPathParams = {
      objectNamePlural: objectMetadataItem.namePlural,
    };

    if (!isDefined(pane) || !store.get(isSplitViewOpenSelector.atom)) {
      navigateApp(AppPath.RecordIndexPage, recordIndexPathParams);

      return;
    }

    const paneLocation = pane.getLocation();
    const isDestroyedRecordPage =
      isDefined(paneLocation) &&
      isMatchingPathname(paneLocation.pathname, AppPath.RecordShowPage);

    if (!isDestroyedRecordPage) {
      return;
    }

    if (pane.panePosition === 'second') {
      pane.closeSecondPane();

      return;
    }

    pane.openInSamePane({
      to: getAppPath(AppPath.RecordIndexPage, recordIndexPathParams),
    });
  };

  const objectLabel = isSingleRecord
    ? objectMetadataItem.labelSingular
    : objectMetadataItem.labelPlural;

  const title = t`Permanently Destroy ${objectLabel}`;
  const subtitle = isSingleRecord
    ? t`Are you sure you want to destroy this ${objectMetadataItem.labelSingular}? It cannot be recovered anymore.`
    : t`Are you sure you want to destroy these ${objectMetadataItem.labelPlural}? They won't be recoverable anymore.`;
  const confirmButtonText = `${t`Permanently Destroy`} ${objectLabel}`;

  return (
    <HeadlessConfirmationModalEngineCommandEffect
      title={title}
      subtitle={subtitle}
      confirmButtonText={confirmButtonText}
      execute={handleExecute}
    />
  );
};
