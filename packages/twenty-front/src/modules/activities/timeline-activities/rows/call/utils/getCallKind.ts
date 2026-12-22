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
  const isInbound = direction === 'INBOUND';

  switch (status) {
    case 'RINGING':
    case 'IN_PROGRESS':
      return { label: t`Ongoing call`, iconName: 'IconPhoneCalling' };
    case 'NO_ANSWER':
      return isInbound
        ? { label: t`Missed call`, iconName: 'IconPhoneX' }
        : { label: t`No answer`, iconName: 'IconPhoneX' };
    case 'BUSY':
      return isInbound
        ? { label: t`Missed call`, iconName: 'IconPhoneX' }
        : { label: t`Busy`, iconName: 'IconPhoneX' };
    case 'VOICEMAIL':
      return { label: t`Voicemail`, iconName: 'IconPhoneX' };
    case 'FAILED':
      return { label: t`Failed call`, iconName: 'IconPhoneOff' };
    case 'ANSWERED':
      return isInbound
        ? { label: t`Incoming call`, iconName: 'IconPhoneIncoming' }
        : { label: t`Outgoing call`, iconName: 'IconPhoneOutgoing' };
    default:
      return { label: t`Call`, iconName: 'IconPhone' };
  }
};
