import { useLingui } from '@lingui/react/macro';
import { Section } from 'twenty-ui/components/layout';
import { IconTerminal } from 'twenty-ui/icon';
import { Card } from 'twenty-ui/primitives/surfaces';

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

  return (
    <Section.Root>
      <Section.Header
        title={t`Logs`}
        description={t`Inspect runtime logs from your workspace`}
      />
      <Card.Root fullWidth>
        <SettingsOptionCardContentSwitch
          Icon={IconTerminal}
          title={t`Log console`}
          description={t`Open the log console at the bottom of the screen`}
          checked={isLogConsoleEnabled}
          onChange={setIsLogConsoleEnabled}
        />
      </Card.Root>
    </Section.Root>
  );
};
