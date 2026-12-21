import { ConditionalAvailabilityVisibilitySettings } from '@/conditional-availability/filter-builder/components/ConditionalAvailabilityVisibilitySettings';
import { useConditionalAvailabilityFilterFields } from '@/conditional-availability/filter-builder/hooks/useConditionalAvailabilityFilterFields';
import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { useObjectMetadataSelectHelpers } from '@/object-metadata/hooks/useObjectMetadataSelectHelpers';
import { IconPicker } from '@/ui/input/components/IconPicker';
import { Select } from '@/ui/input/components/Select';
import { SelectControl } from '@/ui/input/components/SelectControl';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { type WorkflowManualTrigger } from '@/workflow/types/Workflow';
import { WorkflowStepBody } from '@/workflow/workflow-steps/components/WorkflowStepBody';
import { WorkflowStepFooter } from '@/workflow/workflow-steps/components/WorkflowStepFooter';
import { MANUAL_TRIGGER_AVAILABILITY_TYPE_OPTIONS } from '@/workflow/workflow-trigger/constants/ManualTriggerAvailabilityTypeOptions';
import { MANUAL_TRIGGER_IS_PINNED_OPTIONS } from '@/workflow/workflow-trigger/constants/ManualTriggerIsPinnedOptions';
import { getManualTriggerDefaultSettings } from '@/workflow/workflow-trigger/utils/getManualTriggerDefaultSettings';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { TRIGGER_STEP_ID } from 'twenty-shared/workflow';
import { useIcons } from 'twenty-ui/icon/provider';
import { type SelectOption } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

type WorkflowEditTriggerManualProps = {
  trigger: WorkflowManualTrigger;
  triggerOptions:
    | {
        readonly: true;
        onTriggerUpdate?: undefined;
      }
    | {
        readonly?: false;
        onTriggerUpdate: (trigger: WorkflowManualTrigger) => void;
      };
};

const StyledLabel = styled.span`
  color: ${themeCssVariables.font.color.light};
  font-size: ${themeCssVariables.font.size.xs};
  font-weight: ${themeCssVariables.font.weight.semiBold};
  margin-bottom: ${themeCssVariables.spacing[1]};
`;

const StyledDescription = styled.span`
  color: ${themeCssVariables.font.color.light};
  font-size: ${themeCssVariables.font.size.sm};
  margin-top: 1px;
`;

const MANUAL_TRIGGER_VISIBLE_ICON_COUNT = 72;

const StyledFieldContainer = styled.div`
  display: flex;
  flex-direction: column;
`;

const StyledVisibilitySettingsContainer = styled.div`
  margin: calc(-1 * ${themeCssVariables.spacing[3]});
`;

export const WorkflowEditTriggerManual = ({
  trigger,
  triggerOptions,
}: WorkflowEditTriggerManualProps) => {
  const { t } = useLingui();

  const { getIcon } = useIcons();
  const { getSelectIconPropsFromObjectMetadataItem } =
    useObjectMetadataSelectHelpers();
  const maxRecordsFormatted = QUERY_MAX_RECORDS.toLocaleString();

  const { activeNonSystemObjectMetadataItems } =
    useFilteredObjectMetadataItems();

  const availableMetadata: Array<SelectOption<string>> =
    activeNonSystemObjectMetadataItems.map((item) => ({
      label: item.labelPlural,
      value: item.nameSingular,
      ...getSelectIconPropsFromObjectMetadataItem(item),
    }));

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

  const availabilityDescriptions = {
    SINGLE_RECORD: t`The selected record will be passed to your workflow`,
    BULK_RECORDS: t`The selected records (up to ${maxRecordsFormatted}) will be passed to your workflow`,
    GLOBAL: t`No record is required to trigger this workflow`,
  };

  return (
    <>
      <WorkflowStepBody>
        <Select
          dropdownId="workflow-edit-manual-trigger-availability"
          label={t`Availability`}
          description={
            availability?.type
              ? availabilityDescriptions[availability.type]
              : undefined
          }
          fullWidth
          disabled={triggerOptions.readonly}
          value={availability?.type}
          options={MANUAL_TRIGGER_AVAILABILITY_TYPE_OPTIONS.map((option) => ({
            ...option,
            label: t(option.label),
          }))}
          onChange={(availabilityType) => {
            if (triggerOptions.readonly === true) {
              return;
            }

            triggerOptions.onTriggerUpdate({
              ...trigger,
              settings: getManualTriggerDefaultSettings({
                availabilityType,
                activeNonSystemObjectMetadataItems,
                icon: trigger.settings.icon,
                isPinned: trigger.settings.isPinned,
              }),
            });
          }}
          dropdownSideOffset={4}
          dropdownWidth={GenericDropdownContentWidth.ExtraLarge}
        />

        {availability?.type === 'SINGLE_RECORD' ||
        availability?.type === 'BULK_RECORDS' ? (
          <Select
            dropdownId="workflow-edit-manual-trigger-object"
            label={t`Object`}
            description={t`On which object(s) should this trigger be available`}
            fullWidth
            value={availability?.objectNameSingular}
            options={availableMetadata}
            disabled={triggerOptions.readonly}
            onChange={(objectNameSingular) => {
              if (
                triggerOptions.readonly === true ||
                !isDefined(availability)
              ) {
                return;
              }

              triggerOptions.onTriggerUpdate({
                ...trigger,
                settings: {
                  ...trigger.settings,
                  availability: {
                    type: availability.type,
                    objectNameSingular,
                  },
                  objectType: objectNameSingular,
                  outputSchema: {},
                  conditionalAvailability: null,
                },
              });
            }}
            dropdownSideOffset={4}
            dropdownWidth={GenericDropdownContentWidth.ExtraLarge}
            withSearchInput
          />
        ) : null}

        <IconPicker
          dropdownId="workflow-edit-manual-trigger-icon"
          selectedIconKey={trigger.settings.icon}
          dropdownSideOffset={-12}
          dropdownWidth={GenericDropdownContentWidth.ExtraLarge}
          maxIconsVisible={MANUAL_TRIGGER_VISIBLE_ICON_COUNT}
          disabled={triggerOptions.readonly}
          clickableComponent={
            <StyledFieldContainer
              aria-label={t`Command Icon`}
              onClick={(e) => {
                if (triggerOptions.readonly === true) {
                  e.stopPropagation();
                  e.preventDefault();
                }
              }}
            >
              <StyledLabel>{t`Command Icon`}</StyledLabel>
              <SelectControl
                isDisabled={triggerOptions.readonly}
                selectedOption={{
                  Icon: getIcon(trigger.settings.icon),
                  value: trigger.settings.icon || null,
                  label: '',
                }}
              />
              <StyledDescription>{t`The icon your workflow trigger will display in the command menu`}</StyledDescription>
            </StyledFieldContainer>
          }
          onChange={({ iconKey }) => {
            if (triggerOptions.readonly === true) {
              return;
            }

            triggerOptions.onTriggerUpdate({
              ...trigger,
              settings: {
                ...trigger.settings,
                icon: iconKey,
              },
            });
          }}
        />

        <Select
          dropdownId="workflow-edit-manual-trigger-navbar"
          label={t`Navbar`}
          description={t`Display a button in the top navbar to trigger this workflow`}
          fullWidth
          value={trigger.settings.isPinned}
          options={MANUAL_TRIGGER_IS_PINNED_OPTIONS.map((option) => ({
            ...option,
            label: t(option.label),
          }))}
          disabled={triggerOptions.readonly}
          onChange={(updatedValue) => {
            if (triggerOptions.readonly === true) {
              return;
            }

            triggerOptions.onTriggerUpdate({
              ...trigger,
              settings: {
                ...trigger.settings,
                isPinned: updatedValue,
                outputSchema: {},
              },
            });
          }}
          dropdownSideOffset={4}
          dropdownWidth={GenericDropdownContentWidth.ExtraLarge}
        />

        {isCommandMenuItemConditionalAvailabilityEnabled &&
          availability?.type === 'SINGLE_RECORD' && (
            <StyledFieldContainer>
              <StyledLabel>{t`Visibility`}</StyledLabel>
              <StyledVisibilitySettingsContainer>
                <ConditionalAvailabilityVisibilitySettings
                  key={availability.objectNameSingular}
                  instanceId="workflow-edit-manual-trigger-visibility"
                  conditionalAvailability={
                    trigger.settings.conditionalAvailability
                  }
                  filterFields={visibilityFilterFields}
                  readonly={triggerOptions.readonly}
                  onConditionalAvailabilityChange={(
                    conditionalAvailability,
                  ) => {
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
              </StyledVisibilitySettingsContainer>
            </StyledFieldContainer>
          )}
      </WorkflowStepBody>
      {!triggerOptions.readonly && (
        <WorkflowStepFooter stepId={TRIGGER_STEP_ID} />
      )}
    </>
  );
};
