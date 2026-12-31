import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';

import { HeadlessEngineCommandWrapperEffect } from '@/command-menu-item/engine-command/components/HeadlessEngineCommandWrapperEffect';
import { useHeadlessCommandContextApi } from '@/command-menu-item/engine-command/hooks/useHeadlessCommandContextApi';
import { useOpenCoreWorkflowSettingsSidePanel } from '@/object-core/workflows/hooks/useOpenCoreWorkflowSettingsSidePanel';

export const SeeSettingsWorkflowSingleRecordCommand = () => {
  const { selectedRecords } = useHeadlessCommandContextApi();
  const { openCoreWorkflowSettingsSidePanel } =
    useOpenCoreWorkflowSettingsSidePanel();

  const recordId = selectedRecords[0]?.id;

  if (!isDefined(recordId)) {
    throw new Error(
      doNotTranslate('Record ID is required to see workflow settings'),
    );
  }

  return (
    <HeadlessEngineCommandWrapperEffect
      execute={() => openCoreWorkflowSettingsSidePanel(recordId)}
    />
  );
};
