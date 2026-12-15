import { type CallRecordingWidgetTarget } from '@/page-layout/widgets/call-recording/types/CallRecordingWidgetTarget';
import { isDefined } from 'twenty-shared/utils';

export const getCallRecordingWidgetFilter = ({
  targetKind,
  targetRecordId,
}: {
  targetKind: CallRecordingWidgetTarget['targetKind'] | undefined;
  targetRecordId: string | undefined;
}) => {
  if (!isDefined(targetRecordId)) {
    return undefined;
  }

  switch (targetKind) {
    case 'calendarEvent':
      return { calendarEventId: { eq: targetRecordId } };
    case 'call':
      return { callId: { eq: targetRecordId } };
    default:
      return { id: { eq: targetRecordId } };
  }
};
