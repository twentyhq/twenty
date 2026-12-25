import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { useLingui } from '@lingui/react/macro';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { DEFAULT_THEME_COLOR_FALLBACK } from 'twenty-ui/theme';

import { EventCardCallContent } from '@/activities/timeline-activities/rows/call/components/EventCardCallContent';
import { type Call } from '@/activities/timeline-activities/rows/call/types/Call';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { useFindOneRecord } from '@/object-record/hooks/useFindOneRecord';
import { EventCardCallSkeleton } from '@/activities/timeline-activities/rows/call/components/EventCardCallSkeleton';

type EventCardCallProps = {
  callId: string;
};

export const EventCardCall = ({ callId }: EventCardCallProps) => {
  const { t } = useLingui();
  const { objectMetadataItem: callMetadataItem } = useObjectMetadataItem({
    objectNameSingular: StandardObjectNameSingular.Call,
  });

  const {
    record: call,
    loading,
    error,
  } = useFindOneRecord<Call>({
    objectNameSingular: StandardObjectNameSingular.Call,
    objectRecordId: callId,
    recordGqlFields: {
      id: true,
      title: true,
      direction: true,
      status: true,
      startedAt: true,
      answeredAt: true,
      endedAt: true,
      callParticipants: {
        id: true,
        role: true,
        handle: true,
        personId: true,
        workspaceMemberId: true,
        displayName: true,
        person: true,
        workspaceMember: true,
      },
    },
  });

  if (isDefined(error)) {
    const errorCodes = CombinedGraphQLErrors.is(error)
      ? error.errors.map((graphQLError) => graphQLError.extensions?.code)
      : [];

    if (errorCodes.includes('FORBIDDEN')) {
      return <div>{t`You don't have access to this call`}</div>;
    }

    if (errorCodes.includes('NOT_FOUND')) {
      return <div>{t`Call not found`}</div>;
    }

    return <div>{t`Error loading call`}</div>;
  }

  if (loading) {
    return <EventCardCallSkeleton />;
  }

  if (!isDefined(call)) {
    return <div>{t`Call not found`}</div>;
  }

  const statusColor =
    callMetadataItem.fields
      .find((field) => field.name === 'status')
      ?.options?.find((option) => option.value === call.status)?.color ??
    DEFAULT_THEME_COLOR_FALLBACK;

  return <EventCardCallContent call={call} statusColor={statusColor} />;
};
