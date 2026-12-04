import { SETTINGS_ROW_CONTROL_WIDTH } from '@/settings/constants/SettingsRowControlWidth';
import { SettingsOptionCardContentSelect } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSelect';
import { StyledSettingsSelectGroup } from '@/settings/components/SettingsOptions/StyledSettingsSelectGroup';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SettingsSectionAnchor } from '@/settings/components/SettingsSectionAnchor';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';
import { FormatPreferencesSettings } from '@/settings/experience/components/FormatPreferencesSettings';
import { OpenRecordInPreferencePicker } from '@/settings/experience/components/OpenRecordInPreferencePicker';
import { SettingsExperienceNotificationsSection } from '@/settings/experience/components/SettingsExperienceNotificationsSection';
import { UiScalePicker } from '@/settings/experience/components/UiScalePicker';
import { SETTINGS_EXPERIENCE_PAGE } from '@/settings/experience/constants/SettingsExperiencePage';
import { SETTINGS_EXPERIENCE_SECTION_IDS } from '@/settings/experience/constants/SettingsExperienceSectionIds';
import { SETTINGS_EXPERIENCE_TAB_ID } from '@/settings/experience/constants/SettingsExperienceTabId';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { Trans, useLingui } from '@lingui/react/macro';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { IconLanguage, IconTextSize } from 'twenty-ui/icon';
import { Card } from 'twenty-ui/primitives/surfaces';
import { SettingsAppearance } from '~/pages/settings/profile/appearance/components/SettingsAppearance';
import { FeatureFlagKey } from '~/generated-metadata/graphql';
import { LocalePicker } from '~/pages/settings/profile/appearance/components/LocalePicker';

const EXPERIENCE_SECTIONS =
  SETTINGS_EXPERIENCE_PAGE.tabs[SETTINGS_EXPERIENCE_TAB_ID].sections;

export const SettingsExperience = () => {
  const { t } = useLingui();
  const pageLabel = t(SETTINGS_EXPERIENCE_PAGE.label);
  const isWorkspaceAppearanceEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_WORKSPACE_APPEARANCE_ENABLED,
  );

  return (
    <SettingsPageLayout
      title={pageLabel}
      links={[
        {
          children: <Trans>User</Trans>,
          href: getSettingsPath(SettingsPath.ProfilePage),
        },
        { children: pageLabel },
      ]}
    >
      <SettingsPageContainer>
        <SettingsSectionAnchor
          sectionId={SETTINGS_EXPERIENCE_SECTION_IDS.APPEARANCE}
        >
          <SettingsAppearance />
        </SettingsSectionAnchor>

        <SettingsSectionAnchor
          sectionId={SETTINGS_EXPERIENCE_SECTION_IDS.INTERFACE}
        >
          <Section.Root>
            <Section.Header
              title={t(
                EXPERIENCE_SECTIONS[SETTINGS_EXPERIENCE_SECTION_IDS.INTERFACE]
                  .label,
              )}
              description={t`Select your language and adjust the size of the interface`}
            />
            <StyledSettingsSelectGroup
              controlWidth={SETTINGS_ROW_CONTROL_WIDTH}
            >
              <Card.Root>
                <SettingsOptionCardContentSelect
                  Icon={IconLanguage}
                  title={t`Language`}
                  description={t`Used across the interface for you`}
                  divider
                >
                  <LocalePicker />
                </SettingsOptionCardContentSelect>
                <SettingsOptionCardContentSelect
                  Icon={IconTextSize}
                  title={t`Scale`}
                  description={
                    isWorkspaceAppearanceEnabled
                      ? t`Size of the interface, or the workspace default`
                      : t`Size of the interface`
                  }
                >
                  <UiScalePicker />
                </SettingsOptionCardContentSelect>
              </Card.Root>
            </StyledSettingsSelectGroup>
          </Section.Root>
        </SettingsSectionAnchor>

        <SettingsSectionAnchor
          sectionId={SETTINGS_EXPERIENCE_SECTION_IDS.NAVIGATION}
        >
          <Section.Root>
            <Section.Header
              title={t(
                EXPERIENCE_SECTIONS[SETTINGS_EXPERIENCE_SECTION_IDS.NAVIGATION]
                  .label,
              )}
              description={t`Choose where records open by default. Some objects may use a workspace setting`}
            />
            <OpenRecordInPreferencePicker />
          </Section.Root>
        </SettingsSectionAnchor>

        <SettingsExperienceNotificationsSection />

        <SettingsSectionAnchor
          sectionId={SETTINGS_EXPERIENCE_SECTION_IDS.FORMATS}
        >
          <Section.Root>
            <Section.Header
              title={t(
                EXPERIENCE_SECTIONS[SETTINGS_EXPERIENCE_SECTION_IDS.FORMATS]
                  .label,
              )}
              description={t`Configure date, time, number, timezone, and calendar start day`}
            />
            <FormatPreferencesSettings />
          </Section.Root>
        </SettingsSectionAnchor>
        {/* Unified into FormatPreferencesSettings */}
      </SettingsPageContainer>
    </SettingsPageLayout>
  );
};
