import { i18n } from '@lingui/core';
import { isDefined } from 'twenty-shared/utils';

import { CRUD_TOOL_STATUS_LABELS } from '@/ai/constants/CrudToolStatusLabels';
import { type ToolDisplayContext } from '@/ai/types/ToolDisplayContext';
import { type ToolInput } from '@/ai/types/ToolInput';
import { getObjectLabelForCrudOperation } from '@/ai/utils/tool-display/getObjectLabelForCrudOperation';
import { getRecordToolOperation } from '@/ai/utils/tool-display/getRecordToolOperation';
import { pickStatusLabel } from '@/ai/utils/tool-display/pickStatusLabel';

export const buildCrudToolStatusMessage = ({
  toolName,
  toolInput,
  isFinished,
  displayContext,
}: {
  toolName: string;
  toolInput: ToolInput;
  isFinished: boolean;
  displayContext: ToolDisplayContext;
}): string | null => {
  const recordToolOperation = getRecordToolOperation({
    toolName,
    toolInput,
    indexByName: displayContext.indexByName,
  });

  if (!isDefined(recordToolOperation)) {
    return null;
  }

  const objectLabel = getObjectLabelForCrudOperation({
    ...recordToolOperation,
    objectMetadataItems: displayContext.objectMetadataItems,
  });

  if (!isDefined(objectLabel)) {
    return null;
  }

  const verbs = CRUD_TOOL_STATUS_LABELS[recordToolOperation.operation];
  // lingui extract crashes on a spread inside an i18n._() object literal
  const loadingDescriptor = { ...verbs.loading, values: { objectLabel } };
  const completedDescriptor = { ...verbs.completed, values: { objectLabel } };

  return pickStatusLabel({
    isFinished,
    loadingLabel: i18n._(loadingDescriptor),
    completedLabel: i18n._(completedDescriptor),
  });
};
