import { useEnterLayoutCustomizationMode } from '@/layout-customization/hooks/useEnterLayoutCustomizationMode';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';
import { SettingsDiscoveryHeroCard } from '@/settings/components/SettingsDiscoveryHeroCard';
import { SettingsDiscoveryHeroCardFooter } from '@/settings/components/SettingsDiscoveryHeroCardFooter';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SettingsSectionAnchor } from '@/settings/components/SettingsSectionAnchor';
import { SettingsLayoutItemsStats } from '@/settings/layout/components/SettingsLayoutItemsStats';
import { SETTINGS_LAYOUT_PAGE } from '@/settings/layout/constants/SettingsLayoutPage';
import { SETTINGS_LAYOUT_SECTION_IDS } from '@/settings/layout/constants/SettingsLayoutSectionIds';
import { SETTINGS_LAYOUT_TAB_ID } from '@/settings/layout/constants/SettingsLayoutTabId';
import { useLingui } from '@lingui/react/macro';
import { useNavigate } from 'react-router-dom';
import { AppPath, SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { IconLayoutDashboard, IconPencil, IconSparkle2 } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import coverDark from '~/pages/settings/layout/assets/cover-dark.png';
import coverLight from '~/pages/settings/layout/assets/cover-light.png';

const SETTINGS_LAYOUT_HERO_INSTANCE_ID_PREFIX = 'settings-layout-hero';

const LAYOUT_SECTIONS =
  SETTINGS_LAYOUT_PAGE.tabs[SETTINGS_LAYOUT_TAB_ID].sections;

export const SettingsLayout = () => {
  const { t } = useLingui();
  const pageLabel = t(SETTINGS_LAYOUT_PAGE.label);
  const navigate = useNavigate();
  const { enterLayoutCustomizationMode } = useEnterLayoutCustomizationMode();

  const handleCustomize = () => {
    if (enterLayoutCustomizationMode()) {
      navigate(AppPath.Index);
    }
  };

  const heroTabs = [
    {
      id: 'layout_walkthrough',
      title: t`Walkthrough`,
      Icon: IconSparkle2,
      vimeoId: '1217964357',
      hasSound: true,
    },
  ];

  return (
    <SettingsPageLayout
      title={pageLabel}
      links={[
        {
          children: t`Workspace`,
          href: getSettingsPath(SettingsPath.General),
        },
        { children: pageLabel },
      ]}
    >
      <SettingsPageContainer>
        <Section.Root>
          <SettingsDiscoveryHeroCard
            lightSrc={coverLight}
            darkSrc={coverDark}
            instanceIdPrefix={SETTINGS_LAYOUT_HERO_INSTANCE_ID_PREFIX}
            tabs={heroTabs}
            playButtonAriaLabel={t`Watch customization demo`}
            footer={
              <SettingsDiscoveryHeroCardFooter
                Icon={IconLayoutDashboard}
                title={t`Customize layout`}
                description={t`Customize how your workspace looks.`}
                action={
                  <Button
                    size="sm"
                    startIcon={<IconPencil />}
                    onClick={handleCustomize}
                    variant="solid"
                    color="accent"
                  >{t`Customize`}</Button>
                }
              />
            }
          />
        </Section.Root>
        <SettingsSectionAnchor sectionId={SETTINGS_LAYOUT_SECTION_IDS.OVERVIEW}>
          <Section.Root>
            <Section.Header
              title={t(
                LAYOUT_SECTIONS[SETTINGS_LAYOUT_SECTION_IDS.OVERVIEW].label,
              )}
              description={t`All the layout items declared on your workspace`}
            />
            <SettingsLayoutItemsStats />
          </Section.Root>
        </SettingsSectionAnchor>
      </SettingsPageContainer>
    </SettingsPageLayout>
  );
};
