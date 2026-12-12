import { useLingui } from '@lingui/react/macro';
import { Section } from 'twenty-ui/components/layout';
import { IconTerminal } from 'twenty-ui/icon';
import { Card } from 'twenty-ui/primitives/surfaces';
import { formatShortcut } from 'twenty-ui/primitives/typography';

import { useIsLogConsoleAllowed } from '@/log-console/hooks/useIsLogConsoleAllowed';
import { useSetIsLogConsoleEnabled } from '@/log-console/hooks/useSetIsLogConsoleEnabled';
import { isLogConsoleEnabledState } from '@/log-console/states/isLogConsoleEnabledState';
import { SettingsOptionCardContentSwitch } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSwitch';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const SettingsDevelopersLogsSection = () => {
  const { t } = useLingui();
  const isLogConsoleAllowed = useIsLogConsoleAllowed();
  const isLogConsoleEnabled = useAtomStateValue(isLogConsoleEnabledState);
  const { setIsLogConsoleEnabled } = useSetIsLogConsoleEnabled();

  if (!isLogConsoleAllowed) {
    return null;
  }

  const commandMenuShortcut = formatShortcut({ shortcut: ['Mod', 'K'] });
  const logConsoleShortcut = formatShortcut({ shortcut: ['Mod', 'J'] });

  return (
    <Section.Root>
      <Section.Header
        title={t`Logs`}
        description={t`Follow what happens in your workspace: record changes, app logs, webhook calls, security events and usage.`}
      />
      <Card.Root fullWidth>
        <SettingsOptionCardContentSwitch
          Icon={IconTerminal}
          title={t`Log console`}
          description={t`Also available anywhere in the app from the command menu (${commandMenuShortcut}) or with ${logConsoleShortcut}.`}
          checked={isLogConsoleEnabled}
          onChange={setIsLogConsoleEnabled}
        />
      </Card.Root>
    </Section.Root>
  );
};
