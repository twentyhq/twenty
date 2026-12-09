import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { Section } from 'twenty-ui/components/layout';
import { Card } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';

import { useIsInboxWebPushEnabled } from '@/inbox/hooks/useIsInboxWebPushEnabled';
import { SettingsCardSeparator } from '@/settings/components/SettingsCardSeparator';
import { BrowserNotificationPermissionCardContent } from '@/settings/experience/components/BrowserNotificationPermissionCardContent';
import { InboxNotificationPreferences } from '@/settings/experience/components/InboxNotificationPreferences';
import { InboxNotificationPreviewSwitch } from '@/settings/experience/components/InboxNotificationPreviewSwitch';

const StyledNotificationControls = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
`;

export const SettingsExperienceNotificationsSection = () => {
  const { t } = useLingui();
  const isInboxWebPushEnabled = useIsInboxWebPushEnabled();

  if (!isInboxWebPushEnabled) {
    return null;
  }

  return (
    <Section.Root>
      <Section.Header
        title={t`Notifications`}
        description={t`Get push notifications on this device when you are not looking at Twenty. Your choices below apply to every device`}
      />
      <StyledNotificationControls>
        <Card.Root fullWidth>
          <BrowserNotificationPermissionCardContent />
          <SettingsCardSeparator />
          <InboxNotificationPreviewSwitch />
        </Card.Root>
        <InboxNotificationPreferences />
      </StyledNotificationControls>
    </Section.Root>
  );
};
