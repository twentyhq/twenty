import { useRemoveRecordFilter } from '@/object-record/record-filter/hooks/useRemoveRecordFilter';
import { VariablePickerContainer } from '@/ui/input/components/VariablePickerContainer';
import { VariablePickerTrigger } from '@/ui/input/components/VariablePickerTrigger';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { useLayoutEffect, useRef, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { Dropdown, useDropdownPage } from 'twenty-ui/components/navigation';
import {
  IconCalendarEvent,
  IconFilter,
  IconVariablePlus,
} from 'twenty-ui/icon';
import { Button, Input } from 'twenty-ui/primitives/input';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';
import { v4 } from 'uuid';
import { type UpdatePageLayoutFilterInput } from '~/generated-metadata/graphql';

const StyledForm = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
  padding: ${themeCssVariables.spacing[2]};
`;

type ChartDashboardDateFilterCreateFormProps = {
  name: string;
  onNameChange: (value: string) => void;
  onCreate: (label: string) => void;
};

const ChartDashboardDateFilterCreateForm = ({
  name,
  onNameChange,
  onCreate,
}: ChartDashboardDateFilterCreateFormProps) => {
  const { t } = useLingui();
  const { isActive } = useDropdownPage();
  const nameInputRef = useRef<HTMLInputElement>(null);

  useLayoutEffect(() => {
    if (!isActive) {
      return;
    }

    // Wait until the dropdown page has assigned its initial focus.
    const frame = requestAnimationFrame(() => {
      nameInputRef.current?.focus();
    });

    return () => cancelAnimationFrame(frame);
  }, [isActive]);

  return (
    <StyledForm
      onSubmit={(event) => {
        event.preventDefault();
        const label = name.trim();

        if (label.length > 0) {
          onCreate(label);
        }
      }}
    >
      <Input
        ref={nameInputRef}
        size="sm"
        aria-label={t`Filter name`}
        value={name}
        onChange={(event) => onNameChange(event.target.value)}
      />
      <Button
        type="submit"
        size="sm"
        color="accent"
        variant="solid"
        disabled={name.trim().length === 0}
      >
        {t`Create`}
      </Button>
    </StyledForm>
  );
};

type ChartDashboardDateFilterPickerProps = {
  dropdownId: string;
  recordFilterId?: string;
  fieldLabel: string;
  selectedFilterId?: string;
  filters: Pick<UpdatePageLayoutFilterInput, 'id' | 'label'>[];
  onConnect: (filter: { id: string; label: string }) => void;
};

export const ChartDashboardDateFilterPicker = ({
  dropdownId,
  recordFilterId,
  fieldLabel,
  selectedFilterId,
  filters,
  onConnect,
}: ChartDashboardDateFilterPickerProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { closeDropdown } = useCloseDropdown();
  const { removeRecordFilter } = useRemoveRecordFilter();
  const [search, setSearch] = useState('');
  const [name, setName] = useState(fieldLabel);
  const visibleFilters = filters.filter(({ label }) =>
    label.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()),
  );

  const connectFilter = (filter: { id: string; label: string }) => {
    closeDropdown(dropdownId);
    onConnect(filter);

    if (isDefined(recordFilterId)) {
      removeRecordFilter({ recordFilterId });
    }
  };

  return (
    <VariablePickerContainer multiline>
      <DropdownRoot
        dropdownId={dropdownId}
        type="picker"
        onOpenChange={(isOpen) => {
          if (isOpen) {
            setSearch('');
            setName(fieldLabel);
          }
        }}
      >
        <Dropdown.Trigger
          aria-label={t`Connect dashboard filter`}
          render={<VariablePickerTrigger />}
          nativeButton={false}
        >
          <IconVariablePlus size={theme.icon.size.md} />
        </Dropdown.Trigger>
        <DropdownContent
          align="end"
          sideOffset={4}
          width={GenericDropdownContentWidth.ExtraLarge}
        >
          <Dropdown.Page id="root">
            <Dropdown.Header>
              <Dropdown.Title>{t`Dashboard filters`}</Dropdown.Title>
              <Dropdown.Close aria-label={t`Close`} />
            </Dropdown.Header>
            <Dropdown.Search
              autoFocus
              placeholder={t`Search filters`}
              aria-label={t`Search filters`}
              value={search}
              onValueChange={setSearch}
            />
            <Dropdown.Separator />
            <Dropdown.Section scrollable>
              {visibleFilters.map(({ id, label }) => (
                <Dropdown.OptionItem
                  key={id}
                  selected={id === selectedFilterId}
                  onSelect={() => connectFilter({ id, label })}
                  startIcon={<IconCalendarEvent />}
                >
                  {label}
                </Dropdown.OptionItem>
              ))}
              <Dropdown.ActionItem
                page="create"
                startIcon={<IconFilter />}
                onClick={() => setName(fieldLabel)}
              >
                {t`New dashboard filter`}
              </Dropdown.ActionItem>
            </Dropdown.Section>
          </Dropdown.Page>
          <Dropdown.Page id="create" type="panel">
            <Dropdown.Header>
              <Dropdown.Back aria-label={t`Back to dashboard filters`}>
                {t`New dashboard filter`}
              </Dropdown.Back>
              <Dropdown.Close aria-label={t`Close`} />
            </Dropdown.Header>
            <ChartDashboardDateFilterCreateForm
              name={name}
              onNameChange={setName}
              onCreate={(label) => connectFilter({ id: v4(), label })}
            />
          </Dropdown.Page>
        </DropdownContent>
      </DropdownRoot>
    </VariablePickerContainer>
  );
};
