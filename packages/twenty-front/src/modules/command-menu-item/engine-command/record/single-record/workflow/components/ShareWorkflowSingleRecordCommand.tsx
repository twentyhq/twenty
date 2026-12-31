import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';

import { HeadlessEngineCommandWrapperEffect } from '@/command-menu-item/engine-command/components/HeadlessEngineCommandWrapperEffect';
import { useHeadlessCommandContextApi } from '@/command-menu-item/engine-command/hooks/useHeadlessCommandContextApi';
import { useOpenShareWorkflowSidePanel } from '@/object-core/workflows/hooks/useOpenShareWorkflowSidePanel';

export const ShareWorkflowSingleRecordCommand = () => {
  const { selectedRecords } = useHeadlessCommandContextApi();
  const { openShareWorkflowSidePanel } = useOpenShareWorkflowSidePanel();

  const recordId = selectedRecords[0]?.id;

  if (!isDefined(recordId)) {
    throw new Error(
      doNotTranslate('Record ID is required to share a workflow'),
    );
  }

  return (
    <HeadlessEngineCommandWrapperEffect
      execute={() => openShareWorkflowSidePanel(recordId)}
    />
  );
};
