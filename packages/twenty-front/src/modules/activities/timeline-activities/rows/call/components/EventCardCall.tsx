import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { useLingui } from '@lingui/react/macro';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { EventCardCallContent } from '@/activities/timeline-activities/rows/call/components/EventCardCallContent';
import { type Call } from '@/activities/timeline-activities/rows/call/types/Call';
import { useFindOneRecord } from '@/object-record/hooks/useFindOneRecord';

type EventCardCallProps = {
  callId: string;
};

export const EventCardCall = ({ callId }: EventCardCallProps) => {
  const { t } = useLingui();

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
    return <div>{t`Loading...`}</div>;
  }

  if (!isDefined(call)) {
    return <div>{t`Call not found`}</div>;
  }

  return <EventCardCallContent call={call} />;
};
