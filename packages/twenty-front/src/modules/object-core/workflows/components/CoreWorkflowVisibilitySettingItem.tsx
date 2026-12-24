import { useMutation } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconEye } from 'twenty-ui/icon';
import { Tooltip } from 'twenty-ui/primitives/surfaces';

import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import { CommandMenuItemDropdownTrigger } from '@/command-menu/components/CommandMenuItemDropdownTrigger';
import { CORE_WORKFLOW_SETTINGS_ITEM_IDS } from '@/object-core/workflows/constants/CoreWorkflowSettingsItemIds';
import { CORE_WORKFLOW_VISIBILITY_OPTIONS } from '@/object-core/workflows/constants/CoreWorkflowVisibilityOptions';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { useOpenDropdown } from '@/ui/layout/dropdown/hooks/useOpenDropdown';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';
import {
  type GetCoreWorkflowQuery,
  UpdateCoreWorkflowDocument,
} from '~/generated/graphql';
import { logError } from '~/utils/logError';

type CoreWorkflowVisibilitySettingItemProps = {
  coreWorkflow: Pick<
    NonNullable<GetCoreWorkflowQuery['coreWorkflow']>,
    'id' | 'isPrivate' | 'canChangeVisibility'
  >;
};

export const CoreWorkflowVisibilitySettingItem = ({
  coreWorkflow,
}: CoreWorkflowVisibilitySettingItemProps) => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const { openDropdown } = useOpenDropdown();
  const [updateCoreWorkflow, { loading }] = useMutation(
    UpdateCoreWorkflowDocument,
    { client: useApolloCoreClient() },
  );

  const itemId = CORE_WORKFLOW_SETTINGS_ITEM_IDS.VISIBILITY;
  const isDisabled = !coreWorkflow.canChangeVisibility || loading;
  const currentOption = CORE_WORKFLOW_VISIBILITY_OPTIONS.find(
    ({ isPrivate }) => isPrivate === coreWorkflow.isPrivate,
  );

  const handleSelect = async (isPrivate: boolean) => {
    try {
      await updateCoreWorkflow({
        variables: { input: { coreWorkflowId: coreWorkflow.id, isPrivate } },
      });
    } catch (error) {
      logError(error);
      enqueueToast({
        status: 'error',
        children: t`Could not change who can see this workflow`,
      });
    }
  };

  const handleEnter = () => {
    if (!isDisabled) {
      openDropdown({ dropdownComponentInstanceIdFromProps: itemId });
    }
  };

  return (
    <Tooltip
      delay={TooltipDelay.mediumDelay}
      content={t`Only the person who created this workflow can change this`}
      side="bottom"
      disabled={coreWorkflow.canChangeVisibility}
    >
      <div>
        <SelectableListItem itemId={itemId} onEnter={handleEnter}>
          <DropdownRoot dropdownId={itemId} type="picker">
            <CommandMenuItemDropdownTrigger
              id={itemId}
              Icon={IconEye}
              label={t`Visibility`}
              description={
                isDefined(currentOption)
                  ? t(currentOption.contextualText)
                  : undefined
              }
              contextualTextPosition="right"
              disabled={isDisabled}
            />
            <DropdownContent
              side="bottom"
              align="end"
              collisionPadding={{ left: 0, right: 0 }}
            >
              <Dropdown.Section>
                <Dropdown.SelectionGroup
                  aria-label={t`Visibility`}
                  value={currentOption?.contextualText.id ?? null}
                >
                  {CORE_WORKFLOW_VISIBILITY_OPTIONS.map(
                    ({ isPrivate, contextualText }) => (
                      <Dropdown.OptionItem
                        key={contextualText.id}
                        value={contextualText.id}
                        onSelect={() => handleSelect(isPrivate)}
                      >
                        {t(contextualText)}
                      </Dropdown.OptionItem>
                    ),
                  )}
                </Dropdown.SelectionGroup>
              </Dropdown.Section>
            </DropdownContent>
          </DropdownRoot>
        </SelectableListItem>
      </div>
    </Tooltip>
  );
};
