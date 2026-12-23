import { t } from '@lingui/core/macro';

import { type Call } from '@/activities/timeline-activities/rows/call/types/Call';

export type CallKind = {
  label: string;
  rowAction: string;
  iconName: string;
};

export const getCallKind = ({
  direction,
  status,
}: Pick<Call, 'direction' | 'status'>): CallKind => {
  if (status === 'RINGING' || status === 'IN_PROGRESS') {
    return {
      label: t`Ongoing call`,
      rowAction: t`started a call`,
      iconName: 'IconPhoneCalling',
    };
  }

  if (status === 'VOICEMAIL') {
    return {
      label: t({ message: 'Voicemail', context: 'call kind' }),
      rowAction:
        direction === 'OUTBOUND' ? t`left a voicemail` : t`got a voicemail`,
      iconName: 'IconPhoneX',
    };
  }

  if (status === 'FAILED') {
    return {
      label: t`Failed call`,
      rowAction: t`had a call that failed`,
      iconName: 'IconPhoneOff',
    };
  }

  if (direction === 'INBOUND' && status === 'ANSWERED') {
    return {
      label: t`Incoming call`,
      rowAction: t`had an incoming call`,
      iconName: 'IconPhoneIncoming',
    };
  }

  if (
    direction === 'INBOUND' &&
    (status === 'NO_ANSWER' || status === 'BUSY')
  ) {
    return {
      label: t`Missed call`,
      rowAction: t`missed a call`,
      iconName: 'IconPhoneX',
    };
  }

  if (direction === 'OUTBOUND' && status === 'ANSWERED') {
    return {
      label: t`Outgoing call`,
      rowAction: t`made an outgoing call`,
      iconName: 'IconPhoneOutgoing',
    };
  }

  if (direction === 'OUTBOUND' && status === 'NO_ANSWER') {
    return {
      label: t`No answer`,
      rowAction: t`called, no answer`,
      iconName: 'IconPhoneX',
    };
  }

  if (direction === 'OUTBOUND' && status === 'BUSY') {
    return {
      label: t({ message: 'Busy', context: 'call kind' }),
      rowAction: t`called, line busy`,
      iconName: 'IconPhoneX',
    };
  }

  return {
    label: t({ message: 'Call', context: 'call kind' }),
    rowAction: t`made or received a call`,
    iconName: 'IconPhone',
  };
};
