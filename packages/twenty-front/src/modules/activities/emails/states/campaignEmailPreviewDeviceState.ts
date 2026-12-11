import { type EmailPreviewDevice } from '@/activities/emails/types/EmailPreviewDevice';
import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const campaignEmailPreviewDeviceState =
  createAtomState<EmailPreviewDevice | null>({
    key: 'campaignEmailPreviewDeviceState',
    defaultValue: null,
  });
