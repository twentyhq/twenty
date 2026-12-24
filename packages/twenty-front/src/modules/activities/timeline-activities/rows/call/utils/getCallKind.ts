import { t } from '@lingui/core/macro';

import { type Call } from '@/activities/timeline-activities/rows/call/types/Call';

export type CallKind = {
  label: string;
  rowLabel: string | null;
  iconName: string;
};

export const getCallKind = ({
  direction,
  status,
}: Pick<Call, 'direction' | 'status'>): CallKind => {
  if (status === 'RINGING' || status === 'IN_PROGRESS') {
    return {
      label: t`Ongoing call`,
      // The row isn't refreshed when the call ends
      rowLabel: null,
      iconName: 'IconPhoneCalling',
    };
  }

  if (status === 'VOICEMAIL') {
    return {
      label: t({ message: 'Voicemail', context: 'call kind' }),
      rowLabel: t`logged a voicemail`,
      iconName: 'IconPhoneX',
    };
  }

  if (status === 'FAILED') {
    return {
      label: t`Failed call`,
      rowLabel: t`logged a failed call`,
      iconName: 'IconPhoneOff',
    };
  }

  if (direction === 'INBOUND' && status === 'ANSWERED') {
    return {
      label: t`Incoming call`,
      rowLabel: t`logged an incoming call`,
      iconName: 'IconPhoneIncoming',
    };
  }

  if (
    direction === 'INBOUND' &&
    (status === 'NO_ANSWER' || status === 'BUSY')
  ) {
    return {
      label: t`Missed call`,
      rowLabel: t`logged a missed call`,
      iconName: 'IconPhoneX',
    };
  }

  if (direction === 'OUTBOUND' && status === 'ANSWERED') {
    return {
      label: t`Outgoing call`,
      rowLabel: t`logged an outgoing call`,
      iconName: 'IconPhoneOutgoing',
    };
  }

  if (direction === 'OUTBOUND' && status === 'NO_ANSWER') {
    return {
      label: t`No answer`,
      rowLabel: t`logged a call with no answer`,
      iconName: 'IconPhoneX',
    };
  }

  if (direction === 'OUTBOUND' && status === 'BUSY') {
    return {
      label: t({ message: 'Busy', context: 'call kind' }),
      rowLabel: t`logged a call to a busy line`,
      iconName: 'IconPhoneX',
    };
  }

  return {
    label: t({ message: 'Call', context: 'call kind' }),
    rowLabel: null,
    iconName: 'IconPhone',
  };
};
