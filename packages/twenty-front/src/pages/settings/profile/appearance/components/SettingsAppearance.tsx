import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';

import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { SETTINGS_EXPERIENCE_PAGE } from '@/settings/experience/constants/SettingsExperiencePage';
import { SETTINGS_EXPERIENCE_SECTION_IDS } from '@/settings/experience/constants/SettingsExperienceSectionIds';
import { SETTINGS_EXPERIENCE_TABS } from '@/settings/experience/constants/SettingsExperienceTabs';
// Christmas: remove with the theme
import { CHRISTMAS_APPEARANCE_VALUE } from '@/christmas/constants/ChristmasAppearanceValue';
import { useChristmasColorScheme } from '@/christmas/hooks/useChristmasColorScheme';
// Salesfarce: on removal, import useColorScheme from '@/workspace-member/hooks/useColorScheme'
import { useSalesfarceColorScheme } from '@/salesfarce/hooks/useSalesfarceColorScheme';
// Salesfarce: remove with the theme
import { SALESFARCE_APPEARANCE_VALUE } from '@/salesfarce/constants/SalesfarceAppearanceValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import { Section } from 'twenty-ui/components/layout';
import { RadioGroup } from 'twenty-ui/primitives/input';
import { MOBILE_VIEWPORT, themeCssVariables } from 'twenty-ui/theme';
import { SettingsAppearanceOption } from '~/pages/settings/profile/appearance/components/SettingsAppearanceOption';
import { type ColorScheme } from '@/ui/theme/types/ColorScheme';

const StyledChoices = styled.div`
  gap: ${themeCssVariables.spacing[4]};
  width: 100%;

  @media (max-width: ${MOBILE_VIEWPORT}px) {
    overflow-x: auto;
  }
`;

const APPEARANCE_SECTION =
  SETTINGS_EXPERIENCE_PAGE.tabs[SETTINGS_EXPERIENCE_TABS.TABS_IDS.GENERAL]
    .sections[SETTINGS_EXPERIENCE_SECTION_IDS.APPEARANCE];

export const SettingsAppearance = () => {
  const { t } = useLingui();
  const appearanceLabel = t(APPEARANCE_SECTION.label);
  // Salesfarce: on removal, call useColorScheme() instead
  // Christmas: on removal, unwrap useChristmasColorScheme()
  const { colorScheme, setColorScheme } = useChristmasColorScheme(
    useSalesfarceColorScheme(),
  );
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);
  const choices: {
    // Salesfarce: on removal, drop the Salesfarce union
    // Christmas: on removal, drop the Christmas union
    value:
      | ColorScheme
      | typeof SALESFARCE_APPEARANCE_VALUE
      | typeof CHRISTMAS_APPEARANCE_VALUE;
    label: string;
  }[] = [
    { value: doNotTranslate('Light'), label: t`Light` },
    { value: doNotTranslate('Dark'), label: t`Dark` },
    { value: doNotTranslate('System'), label: t`System settings` },
    // Salesfarce: remove with the theme
    { value: SALESFARCE_APPEARANCE_VALUE, label: t`Salesfarce` },
    // Christmas: remove with the theme
    { value: CHRISTMAS_APPEARANCE_VALUE, label: t`Merry CRMas` },
  ];

  return (
    <Section.Root>
      <Section.Header title={appearanceLabel} />
      <RadioGroup
        orientation="horizontal"
        render={<StyledChoices />}
        aria-label={appearanceLabel}
        value={colorScheme}
        disabled={!isDefined(currentWorkspaceMember)}
        // Salesfarce: on removal, drop the Salesfarce union
        // Christmas: on removal, drop the Christmas union
        onValueChange={(
          value:
            | ColorScheme
            | typeof SALESFARCE_APPEARANCE_VALUE
            | typeof CHRISTMAS_APPEARANCE_VALUE,
        ) => {
          void setColorScheme(value);
        }}
      >
        {choices.map(({ value, label }) => (
          <SettingsAppearanceOption
            key={value}
            colorScheme={value}
            label={label}
          />
        ))}
      </RadioGroup>
    </Section.Root>
  );
};
