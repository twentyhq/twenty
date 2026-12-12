import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import { WorkflowVariablesDropdownStepItems } from '@/workflow/workflow-variables/components/WorkflowVariablesDropdownStepItems';
import { WorkflowVariablesDropdownSteps } from '@/workflow/workflow-variables/components/WorkflowVariablesDropdownSteps';
import { SEARCH_VARIABLES_DROPDOWN_ID } from '@/workflow/workflow-variables/constants/SearchVariablesDropdownId';
import { type InputSchemaPropertyType } from 'twenty-shared/workflow';

import { useAvailableVariablesInWorkflowStep } from '@/workflow/workflow-variables/hooks/useAvailableVariablesInWorkflowStep';
import { type StepOutputSchemaV2 } from '@/workflow/workflow-variables/types/StepOutputSchemaV2';
import {
  type WorkflowVariableSelection,
  type WorkflowVariableStepSelection,
} from '@/workflow/workflow-variables/types/WorkflowVariableSelection';
import { useState } from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconVariablePlus } from 'twenty-ui/icon';
import { Tooltip } from 'twenty-ui/primitives/surfaces';
import { useTheme } from 'twenty-ui/theme';
import { VariablePickerTrigger } from '@/ui/input/components/VariablePickerTrigger';
import { useLingui } from '@lingui/react/macro';

type WorkflowVariablesDropdownProps = {
  disabled?: boolean;
  fieldTypesToExclude?: InputSchemaPropertyType[];
  instanceId: string;
  onVariableSelect: (variableSelection: WorkflowVariableSelection) => void;
  shouldDisplayRecordFields: boolean;
  shouldDisplayRecordObjects: boolean;
  shouldDisplayRecordLists?: boolean;
  objectNameSingularsToSelect?: string[];
};

export const WorkflowVariablesDropdown = ({
  disabled,
  fieldTypesToExclude,
  instanceId,
  onVariableSelect,
  shouldDisplayRecordFields,
  shouldDisplayRecordObjects,
  shouldDisplayRecordLists = false,
  objectNameSingularsToSelect,
}: WorkflowVariablesDropdownProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const dropdownId = `${SEARCH_VARIABLES_DROPDOWN_ID}-${instanceId}`;
  const { objectMetadataItems } = useObjectMetadataItems();
  const recordListObjectMetadataIds = shouldDisplayRecordLists
    ? objectMetadataItems
        .filter((objectMetadataItem) =>
          objectNameSingularsToSelect?.includes(
            objectMetadataItem.nameSingular,
          ),
        )
        .map((objectMetadataItem) => objectMetadataItem.id)
    : undefined;
  const availableVariablesInWorkflowStep = useAvailableVariablesInWorkflowStep({
    shouldDisplayRecordFields,
    shouldDisplayRecordObjects,
    fieldTypesToExclude,
    recordListObjectMetadataIds,
  });

  const noAvailableVariables = !isNonEmptyArray(
    availableVariablesInWorkflowStep,
  );

  const initialStep =
    availableVariablesInWorkflowStep.length === 1
      ? availableVariablesInWorkflowStep[0]
      : undefined;

  const [selectedStep, setSelectedStep] = useState<
    StepOutputSchemaV2 | undefined
  >(initialStep);
  const [selectedPath, setSelectedPath] = useState<string[]>([]);

  const handleStepSelect = ({
    stepId,
    path = [],
  }: WorkflowVariableStepSelection) => {
    setSelectedPath(path);
    setSelectedStep(
      availableVariablesInWorkflowStep.find((step) => step.id === stepId),
    );
  };

  const handleBack = () => {
    setSelectedStep(undefined);
  };

  if (disabled || noAvailableVariables) {
    return (
      <Tooltip
        content={t`No variables are available yet. Variables come from the workflow trigger and previous steps.`}
        side="top"
        delay={TooltipDelay.mediumDelay}
        sideOffset={5}
      >
        <VariablePickerTrigger
          disabled={true}
          data-variable-picker-disabled-anchor={dropdownId}
        >
          <IconVariablePlus
            size={theme.icon.size.md}
            color={theme.font.color.light}
          />
        </VariablePickerTrigger>
      </Tooltip>
    );
  }

  return (
    <DropdownRoot
      dropdownId={dropdownId}
      type="picker"
      onOpenChange={(open) => {
        if (!open) {
          return;
        }

        setSelectedStep(initialStep);
        setSelectedPath([]);
      }}
    >
      <Dropdown.Trigger
        aria-label={t`Insert variable`}
        nativeButton={false}
        render={<VariablePickerTrigger />}
      >
        <IconVariablePlus size={theme.icon.size.md} />
      </Dropdown.Trigger>
      <DropdownContent
        align="end"
        sideOffset={4}
        width={GenericDropdownContentWidth.ExtraLarge}
      >
        {!isDefined(selectedStep) ? (
          <WorkflowVariablesDropdownSteps
            steps={availableVariablesInWorkflowStep}
            onSelect={handleStepSelect}
            onVariableSelect={onVariableSelect}
            shouldDisplayRecordObjects={shouldDisplayRecordObjects}
            objectNameSingularsToSelect={objectNameSingularsToSelect}
          />
        ) : (
          <WorkflowVariablesDropdownStepItems
            step={selectedStep}
            initialPath={selectedPath}
            onSelect={onVariableSelect}
            onBack={handleBack}
            shouldDisplayRecordObjects={shouldDisplayRecordObjects}
            objectNameSingularsToSelect={objectNameSingularsToSelect}
          />
        )}
      </DropdownContent>
    </DropdownRoot>
  );
};
