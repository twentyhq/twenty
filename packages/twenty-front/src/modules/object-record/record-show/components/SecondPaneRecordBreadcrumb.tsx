import { css } from '@linaria/core';
import { useLingui } from '@lingui/react/macro';
import { type MouseEvent, useId } from 'react';
import { useNavigate } from 'react-router-dom';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { LightIconButton } from 'twenty-ui/components/input';
import { Dropdown } from 'twenty-ui/components/navigation';
import { Icon } from 'twenty-ui/icon/provider';
import {
  Breadcrumb,
  type BreadcrumbItem,
} from 'twenty-ui/primitives/navigation';
import { themeCssVariables } from 'twenty-ui/theme';

import { ObjectRecordShowPageBreadcrumb } from '@/object-record/record-show/components/ObjectRecordShowPageBreadcrumb';
import { RecordShowPageHeaderRecordTitle } from '@/object-record/record-show/components/RecordShowPageHeaderRecordTitle';
import { secondPaneRecordBreadcrumbsSelector } from '@/object-record/record-show/states/secondPaneRecordBreadcrumbsSelector';
import { getChipLabel } from '@/ui/field/display/utils/getChipLabel';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { isNavigationModifierPressed } from '@/ui/navigation/utils/isNavigationModifierPressed';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const currentRecordClassName = css`
  margin-inline-start: calc(-1 * ${themeCssVariables.spacing[1]} - 1px);
`;

type SecondPaneRecordBreadcrumbProps = {
  objectNameSingular: string;
  objectRecordId: string;
};

export const SecondPaneRecordBreadcrumb = ({
  objectNameSingular,
  objectRecordId,
}: SecondPaneRecordBreadcrumbProps) => {
  const { t } = useLingui();
  const navigate = useNavigate();
  const dropdownId = useId();
  const { closeDropdown } = useCloseDropdown();
  const secondPaneRecordBreadcrumbs = useAtomStateValue(
    secondPaneRecordBreadcrumbsSelector,
  );

  if (!isNonEmptyArray(secondPaneRecordBreadcrumbs)) {
    return (
      <ObjectRecordShowPageBreadcrumb
        objectNameSingular={objectNameSingular}
        objectRecordId={objectRecordId}
      />
    );
  }

  const [firstRecord, ...hiddenRecords] = secondPaneRecordBreadcrumbs;
  const handleRecordClick =
    (historyDelta: number) => (event: MouseEvent<HTMLAnchorElement>) => {
      if (isNavigationModifierPressed(event)) {
        return;
      }

      event.preventDefault();
      closeDropdown(dropdownId);
      void navigate(historyDelta);
    };

  const links: BreadcrumbItem[] = [
    {
      href: firstRecord.href,
      children: getChipLabel(firstRecord.recordName).text,
      onClick: handleRecordClick(firstRecord.historyDelta),
    },
  ];

  if (isNonEmptyArray(hiddenRecords)) {
    const historyLabel = t`Navigation history`;

    links.push({
      children: (
        <DropdownRoot type="menu" dropdownId={dropdownId}>
          <Dropdown.Trigger
            render={
              <LightIconButton
                emphasis="subtle"
                aria-label={historyLabel}
                tooltip={historyLabel}
              >
                <Icon name="IconDots" />
              </LightIconButton>
            }
          />
          <DropdownContent aria-label={historyLabel}>
            <Dropdown.Section scrollable>
              {hiddenRecords.map(({ href, historyDelta, recordName }) => (
                <Dropdown.ActionItem
                  key={historyDelta}
                  render={
                    <a href={href} onClick={handleRecordClick(historyDelta)} />
                  }
                >
                  {getChipLabel(recordName).text}
                </Dropdown.ActionItem>
              ))}
            </Dropdown.Section>
          </DropdownContent>
        </DropdownRoot>
      ),
    });
  }

  links.push({
    className: currentRecordClassName,
    children: (
      <RecordShowPageHeaderRecordTitle
        objectNameSingular={objectNameSingular}
        objectRecordId={objectRecordId}
      />
    ),
  });

  return <Breadcrumb aria-label={t`Breadcrumb`} truncate="all" links={links} />;
};
