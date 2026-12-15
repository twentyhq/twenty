import { useCallRecordingWidgetTarget } from '@/page-layout/widgets/call-recording/hooks/useCallRecordingWidgetTarget';
import { type CallRecordingWidgetTarget } from '@/page-layout/widgets/call-recording/types/CallRecordingWidgetTarget';
import { useQuery } from '@apollo/client/react';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';
import {
  CallRecordingIdForCalendarEventDocument,
  CallRecordingIdForCallDocument,
} from '~/generated-metadata/graphql';

export const useCallRecordingIdForWidget = ({
  skip,
}: {
  skip: boolean;
}): {
  callRecordingId: string | undefined;
  targetKind: CallRecordingWidgetTarget['targetKind'] | undefined;
  loading: boolean;
  error: Error | undefined;
  refetchCallRecordingId: () => Promise<void>;
} => {
  const callRecordingWidgetTarget = useCallRecordingWidgetTarget();
  const targetKind = callRecordingWidgetTarget?.targetKind;
  const targetRecordId = callRecordingWidgetTarget?.recordId;
  const shouldSkipLookup = skip || !isDefined(targetRecordId);

  const calendarEventLookup = useQuery(
    CallRecordingIdForCalendarEventDocument,
    {
      variables: { calendarEventId: targetRecordId ?? '' },
      skip: shouldSkipLookup || targetKind !== 'calendarEvent',
    },
  );

  const callLookup = useQuery(CallRecordingIdForCallDocument, {
    variables: { callId: targetRecordId ?? '' },
    skip: shouldSkipLookup || targetKind !== 'call',
  });

  const callRecordingIdByTargetKind = {
    callRecording: targetRecordId,
    call: callLookup.data?.callRecordingIdForCall ?? undefined,
    calendarEvent:
      calendarEventLookup.data?.callRecordingIdForCalendarEvent ?? undefined,
  } satisfies Record<
    CallRecordingWidgetTarget['targetKind'],
    string | undefined
  >;

  const callRecordingId = isDefined(targetKind)
    ? callRecordingIdByTargetKind[targetKind]
    : undefined;

  const activeLookup = targetKind === 'call' ? callLookup : calendarEventLookup;
  const refetchActiveLookup = activeLookup.refetch;

  const refetchCallRecordingId = useCallback(async () => {
    if (skip || targetKind === 'callRecording' || !isDefined(targetKind)) {
      return;
    }

    await refetchActiveLookup();
  }, [refetchActiveLookup, skip, targetKind]);

  return {
    callRecordingId,
    targetKind,
    loading: activeLookup.loading,
    error: activeLookup.error,
    refetchCallRecordingId,
  };
};
