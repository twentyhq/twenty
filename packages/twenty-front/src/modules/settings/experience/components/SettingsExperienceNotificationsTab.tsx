import { useLingui } from '@lingui/react/macro';
import { Section } from 'twenty-ui/components/layout';
import { Card } from 'twenty-ui/primitives/surfaces';

import { SettingsCardSeparator } from '@/settings/components/SettingsCardSeparator';
import { BrowserNotificationPermissionCardContent } from '@/settings/experience/components/BrowserNotificationPermissionCardContent';
import { InboxNotificationPreferences } from '@/settings/experience/components/InboxNotificationPreferences';
import { InboxNotificationPreviewSwitch } from '@/settings/experience/components/InboxNotificationPreviewSwitch';

export const SettingsExperienceNotificationsTab = () => {
  const { t } = useLingui();

  return (
    <>
      <Section.Root>
        <Section.Header
          title={t`Push notifications`}
          description={t`Get push notifications on this device when you are not looking at Twenty`}
        />
        <Card.Root fullWidth>
          <BrowserNotificationPermissionCardContent />
          <SettingsCardSeparator />
          <InboxNotificationPreviewSwitch />
        </Card.Root>
      </Section.Root>
      <Section.Root>
        <Section.Header
          title={t`Inbox`}
          description={t`Choose the badge each chat shows in your inbox and when to get a push notification. Applies to every device`}
        />
        <InboxNotificationPreferences />
      </Section.Root>
    </>
  );
};
