import { ConditionalAvailabilityVisibilitySettings } from '@/conditional-availability/filter-builder/components/ConditionalAvailabilityVisibilitySettings';
import { useConditionalAvailabilityFilterFields } from '@/conditional-availability/filter-builder/hooks/useConditionalAvailabilityFilterFields';
import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { TabList } from '@/ui/layout/tab-list/components/TabList';
import { TabListRoot } from '@/ui/layout/tab-list/components/TabListRoot';
import { activeTabIdComponentState } from '@/ui/layout/tab-list/states/activeTabIdComponentState';
import { type SingleTabProps } from '@/ui/layout/tab-list/types/SingleTabProps';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { type WorkflowManualTrigger } from '@/workflow/types/Workflow';
import { WorkflowStepBody } from '@/workflow/workflow-steps/components/WorkflowStepBody';
import { WorkflowStepFooter } from '@/workflow/workflow-steps/components/WorkflowStepFooter';
import { WorkflowStepTabPanel } from '@/workflow/workflow-steps/components/WorkflowStepTabPanel';
import { WorkflowEditTriggerManualSettingsFields } from '@/workflow/workflow-trigger/components/WorkflowEditTriggerManualSettingsFields';
import { MANUAL_TRIGGER_TAB_LIST_COMPONENT_ID } from '@/workflow/workflow-trigger/constants/ManualTriggerTabListComponentId';
import { MANUAL_TRIGGER_TABS } from '@/workflow/workflow-trigger/constants/ManualTriggerTabs';
import { type WorkflowManualTriggerOptions } from '@/workflow/workflow-trigger/types/WorkflowManualTriggerOptions';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { TRIGGER_STEP_ID } from 'twenty-shared/workflow';
import { IconEye, IconEyeX, IconSettings } from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

type WorkflowEditTriggerManualProps = {
  trigger: WorkflowManualTrigger;
  triggerOptions: WorkflowManualTriggerOptions;
};

const StyledTabListContainer = styled.div`
  background-color: ${themeCssVariables.background.secondary};
  padding-left: ${themeCssVariables.spacing[2]};
`;

export const WorkflowEditTriggerManual = ({
  trigger,
  triggerOptions,
}: WorkflowEditTriggerManualProps) => {
  const { t } = useLingui();

  const { activeNonSystemObjectMetadataItems } =
    useFilteredObjectMetadataItems();

  const availability = trigger.settings.availability;

  const isCommandMenuItemConditionalAvailabilityEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_COMMAND_MENU_ITEM_CONDITIONAL_AVAILABILITY_ENABLED,
  );

  const singleRecordObjectNameSingular =
    availability?.type === 'SINGLE_RECORD'
      ? availability.objectNameSingular
      : undefined;

  const visibilityFilterFields = useConditionalAvailabilityFilterFields({
    objectMetadataId: activeNonSystemObjectMetadataItems.find(
      ({ nameSingular }) => nameSingular === singleRecordObjectNameSingular,
    )?.id,
  });

  const isVisibilityTabAvailable =
    isCommandMenuItemConditionalAvailabilityEnabled &&
    availability?.type === 'SINGLE_RECORD';

  const tabs: SingleTabProps[] = [
    {
      id: MANUAL_TRIGGER_TABS.SETTINGS,
      title: t`Settings`,
      Icon: IconSettings,
    },
    {
      id: MANUAL_TRIGGER_TABS.VISIBILITY,
      title: t`Visibility`,
      Icon: isDefined(trigger.settings.conditionalAvailability)
        ? IconEyeX
        : IconEye,
    },
  ];

  const activeTabId = useAtomComponentStateValue(
    activeTabIdComponentState,
    MANUAL_TRIGGER_TAB_LIST_COMPONENT_ID,
  );
  const isVisibilityTabActive =
    isVisibilityTabAvailable && activeTabId === MANUAL_TRIGGER_TABS.VISIBILITY;

  if (!isVisibilityTabAvailable) {
    return (
      <>
        <WorkflowStepBody>
          <WorkflowEditTriggerManualSettingsFields
            trigger={trigger}
            triggerOptions={triggerOptions}
          />
        </WorkflowStepBody>
        {!triggerOptions.readonly && (
          <WorkflowStepFooter stepId={TRIGGER_STEP_ID} />
        )}
      </>
    );
  }

  return (
    <TabListRoot componentInstanceId={MANUAL_TRIGGER_TAB_LIST_COMPONENT_ID}>
      <StyledTabListContainer>
        <TabList
          aria-label={t`Trigger configuration`}
          tabs={tabs}
          componentInstanceId={MANUAL_TRIGGER_TAB_LIST_COMPONENT_ID}
          behaveAsLinks={false}
        />
      </StyledTabListContainer>
      <WorkflowStepTabPanel
        value={
          isVisibilityTabActive
            ? MANUAL_TRIGGER_TABS.VISIBILITY
            : MANUAL_TRIGGER_TABS.SETTINGS
        }
      >
        {isVisibilityTabActive ? (
          <WorkflowStepBody paddingBlock="0" paddingInline="0">
            <ConditionalAvailabilityVisibilitySettings
              key={availability.objectNameSingular}
              instanceId="workflow-edit-manual-trigger-visibility"
              conditionalAvailability={trigger.settings.conditionalAvailability}
              filterFields={visibilityFilterFields}
              readonly={triggerOptions.readonly}
              onConditionalAvailabilityChange={(conditionalAvailability) => {
                if (triggerOptions.readonly === true) {
                  return;
                }

                triggerOptions.onTriggerUpdate({
                  ...trigger,
                  settings: {
                    ...trigger.settings,
                    conditionalAvailability,
                  },
                });
              }}
            />
          </WorkflowStepBody>
        ) : (
          <WorkflowStepBody>
            <WorkflowEditTriggerManualSettingsFields
              trigger={trigger}
              triggerOptions={triggerOptions}
            />
          </WorkflowStepBody>
        )}
      </WorkflowStepTabPanel>
      {!triggerOptions.readonly && (
        <WorkflowStepFooter stepId={TRIGGER_STEP_ID} />
      )}
    </TabListRoot>
  );
};
