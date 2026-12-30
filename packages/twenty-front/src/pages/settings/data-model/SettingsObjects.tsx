import { NavigationButton } from '@/ui/input/components/NavigationButton';

import { isDDLLockedState } from '@/client-config/states/isDDLLockedState';
import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';
import { SettingsDiscoveryHeroCard } from '@/settings/components/SettingsDiscoveryHeroCard';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import DarkCoverImage from '@/settings/data-model/assets/cover-dark.png';
import LightCoverImage from '@/settings/data-model/assets/cover-light.png';
import { SETTINGS_DATA_MODEL_PAGE } from '@/settings/data-model/constants/SettingsDataModelPage';
import { SETTINGS_DATA_MODEL_TAB_IDS } from '@/settings/data-model/constants/SettingsDataModelTabIds';
import { SETTINGS_DATA_MODEL_TAB_LIST_COMPONENT_ID } from '@/settings/data-model/constants/SettingsDataModelTabListComponentId';
import { SettingsEventTypesSection } from '@/settings/data-model/event-types/components/SettingsEventTypesSection';
import { SettingsTabBar } from '@/settings/components/layout/SettingsTabBar';
import { useSettingsActiveTabId } from '@/settings/components/layout/useSettingsActiveTabId';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useLingui } from '@lingui/react/macro';
import { FeatureFlagKey, SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import {
  IconBox,
  IconEye,
  IconPlus,
  IconSparkle2,
  IconTimelineEvent,
} from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { SettingsObjectTable } from '~/pages/settings/data-model/SettingsObjectTable';

const SETTINGS_DATA_MODEL_HERO_INSTANCE_ID_PREFIX = 'settings-data-model-hero';

export const SettingsObjects = () => {
  const { t } = useLingui();

  const { objectMetadataItems } = useFilteredObjectMetadataItems();
  const isDDLLocked = useAtomStateValue(isDDLLockedState);

  const isEventTypesEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_EVENT_TYPES_ENABLED,
  );

  const tabs = [
    {
      id: SETTINGS_DATA_MODEL_TAB_IDS.OBJECTS,
      title: t`Objects`,
      Icon: IconBox,
    },
    {
      id: SETTINGS_DATA_MODEL_TAB_IDS.EVENT_TYPES,
      title: t`Event types`,
      Icon: IconTimelineEvent,
    },
  ];

  const activeTabId = useSettingsActiveTabId(
    SETTINGS_DATA_MODEL_TAB_LIST_COMPONENT_ID,
    tabs.map(({ id }) => id),
  );

  const isEventTypesTabActive =
    isEventTypesEnabled &&
    activeTabId === SETTINGS_DATA_MODEL_TAB_IDS.EVENT_TYPES;

  const heroTabs = [
    {
      id: 'data_model_walkthrough',
      title: t`Walkthrough`,
      Icon: IconSparkle2,
      vimeoId: '1217964359',
      hasSound: true,
    },
  ];

  return (
    <SettingsPageLayout
      title={t(SETTINGS_DATA_MODEL_PAGE.label)}
      actionButton={
        !isEventTypesTabActive &&
        (isDDLLocked ? (
          <Button
            startIcon={<IconPlus />}
            size="sm"
            disabled
            variant="solid"
            color="accent"
          >{t`Add object`}</Button>
        ) : (
          <NavigationButton
            to={getSettingsPath(SettingsPath.NewObject)}
            startIcon={<IconPlus />}
            size="sm"
            variant="solid"
            color="accent"
          >{t`Add object`}</NavigationButton>
        ))
      }
      links={[
        {
          children: t`Workspace`,
          href: getSettingsPath(SettingsPath.General),
        },
        { children: isEventTypesTabActive ? t`Event types` : t`Objects` },
      ]}
      secondaryBar={
        isEventTypesEnabled ? (
          <SettingsTabBar
            aria-label={t(SETTINGS_DATA_MODEL_PAGE.label)}
            tabs={tabs}
            componentInstanceId={SETTINGS_DATA_MODEL_TAB_LIST_COMPONENT_ID}
          />
        ) : undefined
      }
    >
      {isEventTypesTabActive ? (
        <SettingsPageContainer>
          <SettingsEventTypesSection />
        </SettingsPageContainer>
      ) : (
        <SettingsPageContainer>
          <Section.Root>
            <SettingsDiscoveryHeroCard
              lightSrc={LightCoverImage}
              darkSrc={DarkCoverImage}
              instanceIdPrefix={SETTINGS_DATA_MODEL_HERO_INSTANCE_ID_PREFIX}
              tabs={heroTabs}
              playButtonAriaLabel={t`Watch data model demo`}
            />
          </Section.Root>
          <Section.Root>
            <Section.Header
              title={t`Objects`}
              description={t`Manage objects, fields and relationships`}
            />
            <SettingsObjectTable objectMetadataItems={objectMetadataItems} />
          </Section.Root>
          <Section.Root>
            <Section.Header
              title={t`Visualize data model`}
              description={t`See your data structure as an interactive diagram`}
            />
            <NavigationButton
              to={getSettingsPath(SettingsPath.ObjectOverview)}
              size="md"
              startIcon={<IconEye />}
              variant="outline"
            >{t`Visualize`}</NavigationButton>
          </Section.Root>
        </SettingsPageContainer>
      )}
    </SettingsPageLayout>
  );
};
