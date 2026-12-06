import { useConditionalAvailabilityFilterFields } from '@/conditional-availability/filter-builder/hooks/useConditionalAvailabilityFilterFields';
import { convertConditionalAvailabilityNodeToFilterGroup } from '@/conditional-availability/filter-builder/nodes-to-filters/utils/convertConditionalAvailabilityNodeToFilterGroup';
import { useNavigationMenuItemEditController } from '@/navigation-menu-item/edit/hooks/useNavigationMenuItemEditController';
import { getNavigationMenuItemVisibilityRuleSummary } from '@/navigation-menu-item/edit/utils/getNavigationMenuItemVisibilityRuleSummary';
import { useNavigationMenuItemVisibilitySidePanel } from '@/side-panel/hooks/useNavigationMenuItemVisibilitySidePanel';
import { SelectOptionIcon } from '@/ui/input/components/SelectOptionIcon';
import { useLingui } from '@lingui/react/macro';
import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { isDefined } from 'twenty-shared/utils';
import { Dropdown, useDropdownPage } from 'twenty-ui/components/navigation';
import { IconEdit, IconEye, IconEyeX } from 'twenty-ui/icon';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

type NavigationMenuItemVisibilityPageProps = {
  item: Pick<NavigationMenuItem, 'id' | 'conditionalAvailability'>;
};

export const NavigationMenuItemVisibilityPage = ({
  item,
}: NavigationMenuItemVisibilityPageProps) => {
  const { t } = useLingui();
  const { goBack } = useDropdownPage();
  const { updateItem } = useNavigationMenuItemEditController('workspace');
  const {
    openNavigationMenuItemVisibilityInSidePanel,
    closeNavigationMenuItemVisibilityInSidePanel,
  } = useNavigationMenuItemVisibilitySidePanel();
  const filterFields = useConditionalAvailabilityFilterFields({
    objectMetadataId: null,
  });

  const hasRule = isDefined(item.conditionalAvailability);

  const filterGroup = hasRule
    ? convertConditionalAvailabilityNodeToFilterGroup({
        node: item.conditionalAvailability as ConditionalEvaluationNode,
        filterFields,
      })
    : null;

  const ruleSummary = isDefined(filterGroup)
    ? getNavigationMenuItemVisibilityRuleSummary({ filterGroup, filterFields })
    : undefined;

  const openRuleInSidePanel = () =>
    openNavigationMenuItemVisibilityInSidePanel(item.id);

  return (
    <Dropdown.Page id="visibility">
      <Dropdown.Back>{t`Visibility`}</Dropdown.Back>
      <Dropdown.Section>
        <Dropdown.OptionItem
          startIcon={<SelectOptionIcon Icon={IconEye} />}
          selected={!hasRule}
          indicator="check"
          closeOnSelect={false}
          onSelect={() => {
            updateItem(item.id, { conditionalAvailability: null });
            closeNavigationMenuItemVisibilityInSidePanel(item.id);
            goBack();
          }}
        >
          {t`Everyone`}
        </Dropdown.OptionItem>
        <Dropdown.OptionItem
          startIcon={<SelectOptionIcon Icon={IconEyeX} />}
          selected={hasRule}
          indicator="check"
          closeOnSelect={!hasRule}
          onSelect={() => {
            if (!hasRule) {
              openRuleInSidePanel();
            }
          }}
        >
          {t`Custom rule`}
        </Dropdown.OptionItem>
      </Dropdown.Section>
      {hasRule && (
        <>
          <Dropdown.Separator />
          <Dropdown.Section>
            <Dropdown.OptionItem
              startIcon={<SelectOptionIcon Icon={IconEdit} />}
              description={ruleSummary}
              onSelect={openRuleInSidePanel}
            >
              {t`Edit rule`}
            </Dropdown.OptionItem>
          </Dropdown.Section>
        </>
      )}
    </Dropdown.Page>
  );
};
