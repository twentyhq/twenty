import { useRemoveRecordFilter } from '@/object-record/record-filter/hooks/useRemoveRecordFilter';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { useState } from 'react';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconCalendar, IconPlus, IconVariablePlus } from 'twenty-ui/icon';
import { Button, Input } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';
import { v4 } from 'uuid';
import { type UpdatePageLayoutFilterInput } from '~/generated-metadata/graphql';

const StyledForm = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
  padding: ${themeCssVariables.spacing[2]};
`;

type ChartDashboardDateFilterPickerProps = {
  recordFilterId: string;
  fieldLabel: string;
  filters: Pick<UpdatePageLayoutFilterInput, 'id' | 'label'>[];
  onConnect: (filter: { id: string; label: string }) => void;
};

export const ChartDashboardDateFilterPicker = ({
  recordFilterId,
  fieldLabel,
  filters,
  onConnect,
}: ChartDashboardDateFilterPickerProps) => {
  const { t } = useLingui();
  const { closeDropdown } = useCloseDropdown();
  const { removeRecordFilter } = useRemoveRecordFilter();
  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState(fieldLabel);
  const dropdownId = `chart-dashboard-date-filter-${recordFilterId}`;

  const connectFilter = (filter: { id: string; label: string }) => {
    closeDropdown(dropdownId);
    onConnect(filter);
    removeRecordFilter({ recordFilterId });
  };

  return (
    <DropdownRoot
      dropdownId={dropdownId}
      type="picker"
      onOpenChange={(isOpen) => {
        if (isOpen) {
          setIsCreating(false);
          setName(fieldLabel);
        }
      }}
    >
      <Dropdown.Trigger
        aria-label={t`Connect dashboard filter`}
        render={
          <Button variant="ghost" size="sm" startIcon={<IconVariablePlus />} />
        }
      />
      <DropdownContent align="end" sideOffset={4} width={240}>
        <Dropdown.Header>
          <Dropdown.Title>
            {isCreating ? t`New dashboard filter` : t`Dashboard filters`}
          </Dropdown.Title>
          <Dropdown.Close aria-label={t`Close`} />
        </Dropdown.Header>
        {isCreating ? (
          <StyledForm
            onSubmit={(event) => {
              event.preventDefault();
              const label = name.trim();

              if (label) {
                connectFilter({ id: v4(), label });
              }
            }}
          >
            <Input
              aria-label={t`Filter name`}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            <Button
              type="submit"
              size="sm"
              color="accent"
              variant="solid"
              disabled={name.trim().length === 0}
            >
              {t`Create and connect`}
            </Button>
          </StyledForm>
        ) : (
          <Dropdown.Section scrollable>
            {filters.map(({ id, label }) => (
              <Dropdown.OptionItem
                key={id}
                onSelect={() => connectFilter({ id, label })}
                startIcon={<IconCalendar />}
              >
                {label}
              </Dropdown.OptionItem>
            ))}
            <Dropdown.OptionItem
              closeOnSelect={false}
              onSelect={() => setIsCreating(true)}
              startIcon={<IconPlus />}
            >
              {t`New dashboard filter`}
            </Dropdown.OptionItem>
          </Dropdown.Section>
        )}
      </DropdownContent>
    </DropdownRoot>
  );
};
