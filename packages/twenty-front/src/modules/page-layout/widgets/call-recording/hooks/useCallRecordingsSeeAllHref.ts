import { objectMetadataItemFamilySelector } from '@/object-metadata/states/objectMetadataItemFamilySelector';
import { useCallRecordingWidgetTarget } from '@/page-layout/widgets/call-recording/hooks/useCallRecordingWidgetTarget';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { indexViewIdFromObjectMetadataItemFamilySelector } from '@/views/states/selectors/indexViewIdFromObjectMetadataItemFamilySelector';
import {
  AppPath,
  StandardObjectNameSingular,
  ViewFilterOperand,
} from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';

export const useCallRecordingsSeeAllHref = (): string | undefined => {
  const callRecordingWidgetTarget = useCallRecordingWidgetTarget();

  const callRecordingObjectMetadataItem = useAtomFamilySelectorValue(
    objectMetadataItemFamilySelector,
    {
      objectName: StandardObjectNameSingular.CallRecording,
      objectNameType: 'singular',
    },
  );

  const indexViewId = useAtomFamilySelectorValue(
    indexViewIdFromObjectMetadataItemFamilySelector,
    { objectMetadataItemId: callRecordingObjectMetadataItem?.id ?? '' },
  );

  if (
    !isDefined(callRecordingWidgetTarget) ||
    callRecordingWidgetTarget.targetKind === 'callRecording' ||
    !isDefined(callRecordingObjectMetadataItem)
  ) {
    return undefined;
  }

  return getAppPath(
    AppPath.RecordIndexPage,
    {
      objectNamePlural: callRecordingObjectMetadataItem.namePlural,
    },
    {
      filter: {
        [callRecordingWidgetTarget.targetKind]: {
          [ViewFilterOperand.IS]: {
            selectedRecordIds: [callRecordingWidgetTarget.recordId],
          },
        },
      },
      viewId: indexViewId,
    },
  );
};
