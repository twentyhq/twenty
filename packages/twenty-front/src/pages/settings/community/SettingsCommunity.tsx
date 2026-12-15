import { SETTINGS_COMMUNITY_PAGE } from '@/settings/community/constants/SettingsCommunityPage';
import { SETTINGS_COMMUNITY_SECTION_IDS } from '@/settings/community/constants/SettingsCommunitySectionIds';
import { SETTINGS_COMMUNITY_TAB_ID } from '@/settings/community/constants/SettingsCommunityTabId';
import { SettingsCard } from '@/settings/components/SettingsCard';
import { SettingsDiscoveryHeroCard } from '@/settings/components/SettingsDiscoveryHeroCard';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SettingsSectionAnchor } from '@/settings/components/SettingsSectionAnchor';
import { SettingsLabContent } from '@/settings/lab/components/SettingsLabContent';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';
import { styled } from '@linaria/react';
import { Section } from 'twenty-ui/components/layout';
import {
  IconBrandX,
  IconBriefcase,
  IconTransform,
  type IconComponent,
} from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';
import { MOBILE_VIEWPORT, useTheme, themeCssVariables } from 'twenty-ui/theme';
import coverDark from '~/pages/settings/community/assets/cover-dark.png';
import coverLight from '~/pages/settings/community/assets/cover-light.png';
import { useLingui } from '@lingui/react/macro';

const SETTINGS_COMMUNITY_HERO_INSTANCE_ID_PREFIX = 'settings-community-hero';

const COMMUNITY_SECTIONS =
  SETTINGS_COMMUNITY_PAGE.tabs[SETTINGS_COMMUNITY_TAB_ID].sections;

const StyledCardsGrid = styled.div`
  display: grid;
  gap: ${themeCssVariables.spacing[2]};
  grid-template-columns: repeat(2, minmax(0, 1fr));

  @media (max-width: ${MOBILE_VIEWPORT}px) {
    grid-template-columns: 1fr;
  }
`;

const StyledFeaturesContent = styled.div`
  display: grid;
  gap: ${themeCssVariables.spacing[4]};
`;

type SettingsCommunityLink = {
  href: string;
  Icon: IconComponent;
  iconColor: string;
  cardTitle: string;
};

export const SettingsCommunity = () => {
  const { t } = useLingui();
  const theme = useTheme();
  const pageLabel = t(SETTINGS_COMMUNITY_PAGE.label);
  const { getIcon } = useIcons();
  const IconBrandDiscord = getIcon('IconBrandDiscord');

  const socialLinks: SettingsCommunityLink[] = [
    {
      href: 'https://discord.com/invite/cx5n4Jzs57',
      Icon: IconBrandDiscord,
      iconColor: themeCssVariables.color.blue9,
      cardTitle: t`Join our Discord`,
    },
    {
      href: 'https://x.com/twentycrm',
      Icon: IconBrandX,
      iconColor: themeCssVariables.font.color.primary,
      cardTitle: t`Follow us on X`,
    },
  ];

  return (
    <SettingsPageLayout
      title={pageLabel}
      links={[
        {
          children: t`Other`,
          href: getSettingsPath(SettingsPath.Community),
        },
        { children: pageLabel },
      ]}
    >
      <SettingsPageContainer>
        <Section.Root>
          <SettingsDiscoveryHeroCard
            lightSrc={coverLight}
            darkSrc={coverDark}
            instanceIdPrefix={SETTINGS_COMMUNITY_HERO_INSTANCE_ID_PREFIX}
            tabs={[]}
          />
        </Section.Root>

        <SettingsSectionAnchor
          sectionId={SETTINGS_COMMUNITY_SECTION_IDS.JOIN_THE_COMMUNITY}
        >
          <Section.Root>
            <Section.Header
              title={t(
                COMMUNITY_SECTIONS[
                  SETTINGS_COMMUNITY_SECTION_IDS.JOIN_THE_COMMUNITY
                ].label,
              )}
              description={t`Stay up to date with product news and community updates.`}
            />
            <StyledCardsGrid>
              {socialLinks.map(({ href, Icon, iconColor, cardTitle }) => (
                <SettingsCard
                  key={href}
                  href={href}
                  Icon={
                    <Icon
                      size={theme.icon.size.md}
                      stroke={theme.icon.stroke.sm}
                    />
                  }
                  iconColor={iconColor}
                  title={cardTitle}
                />
              ))}
            </StyledCardsGrid>
          </Section.Root>
        </SettingsSectionAnchor>

        <SettingsSectionAnchor
          sectionId={SETTINGS_COMMUNITY_SECTION_IDS.PARTNERS}
        >
          <Section.Root>
            <Section.Header
              title={t(
                COMMUNITY_SECTIONS[SETTINGS_COMMUNITY_SECTION_IDS.PARTNERS]
                  .label,
              )}
              description={t`Hire a partner to help you implement and customize Twenty.`}
            />
            <SettingsCard
              href="https://twenty.com/partners/list"
              Icon={
                <IconBriefcase
                  size={theme.icon.size.md}
                  stroke={theme.icon.stroke.sm}
                />
              }
              title={t`Browse partners`}
            />
          </Section.Root>
        </SettingsSectionAnchor>

        <SettingsSectionAnchor
          sectionId={SETTINGS_COMMUNITY_SECTION_IDS.FEATURES}
        >
          <Section.Root>
            <Section.Header
              title={t(
                COMMUNITY_SECTIONS[SETTINGS_COMMUNITY_SECTION_IDS.FEATURES]
                  .label,
              )}
              description={t`Try our upcoming features. Note they are still in beta. Please bear with us and report any issues you find.`}
            />
            <StyledFeaturesContent>
              <SettingsLabContent />
              <SettingsCard
                href="https://twenty.com/releases"
                Icon={
                  <IconTransform
                    size={theme.icon.size.md}
                    stroke={theme.icon.stroke.sm}
                  />
                }
                title={t`Read changelog`}
              />
            </StyledFeaturesContent>
          </Section.Root>
        </SettingsSectionAnchor>
      </SettingsPageContainer>
    </SettingsPageLayout>
  );
};
