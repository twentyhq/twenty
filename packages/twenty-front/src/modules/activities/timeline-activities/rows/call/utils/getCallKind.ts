import { t } from '@lingui/core/macro';

import { type Call } from '@/activities/timeline-activities/rows/call/types/Call';

export type CallKind = {
  label: string;
  iconName: string;
};

export const getCallKind = ({
  direction,
  status,
}: Pick<Call, 'direction' | 'status'>): CallKind => {
  if (status === 'RINGING' || status === 'IN_PROGRESS') {
    return { label: t`Ongoing call`, iconName: 'IconPhoneCalling' };
  }

  if (status === 'VOICEMAIL') {
    return {
      label: t({ message: 'Voicemail', context: 'call kind' }),
      iconName: 'IconPhoneX',
    };
  }

  if (status === 'FAILED') {
    return { label: t`Failed call`, iconName: 'IconPhoneOff' };
  }

  if (direction === 'INBOUND' && status === 'ANSWERED') {
    return { label: t`Incoming call`, iconName: 'IconPhoneIncoming' };
  }

  if (
    direction === 'INBOUND' &&
    (status === 'NO_ANSWER' || status === 'BUSY')
  ) {
    return { label: t`Missed call`, iconName: 'IconPhoneX' };
  }

  if (direction === 'OUTBOUND' && status === 'ANSWERED') {
    return { label: t`Outgoing call`, iconName: 'IconPhoneOutgoing' };
  }

  if (direction === 'OUTBOUND' && status === 'NO_ANSWER') {
    return { label: t`No answer`, iconName: 'IconPhoneX' };
  }

  if (direction === 'OUTBOUND' && status === 'BUSY') {
    return {
      label: t({ message: 'Busy', context: 'call kind' }),
      iconName: 'IconPhoneX',
    };
  }

  return {
    label: t({ message: 'Call', context: 'call kind' }),
    iconName: 'IconPhone',
  };
};
