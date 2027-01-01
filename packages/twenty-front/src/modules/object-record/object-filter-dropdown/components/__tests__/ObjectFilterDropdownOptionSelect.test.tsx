import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, useState } from 'react';
import { Dropdown } from 'twenty-ui/components/navigation';

import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { ObjectFilterDropdownOptionSelect } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownOptionSelect';
import { ObjectFilterDropdownComponentInstanceContext } from '@/object-record/object-filter-dropdown/states/contexts/ObjectFilterDropdownComponentInstanceContext';
import { fieldMetadataItemIdUsedInDropdownComponentState } from '@/object-record/object-filter-dropdown/states/fieldMetadataItemIdUsedInDropdownComponentState';
import { objectFilterDropdownCurrentRecordFilterComponentState } from '@/object-record/object-filter-dropdown/states/objectFilterDropdownCurrentRecordFilterComponentState';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { FieldMetadataType, ViewFilterOperand } from 'twenty-shared/types';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';

let mockSourceFieldSelectOptions: FieldMetadataItemOption[] = [];

jest.mock(
  '@/object-record/object-filter-dropdown/hooks/useOptionsForSelect',
  () => ({
    useOptionsForSelect: () => ({
      selectOptions: mockSourceFieldSelectOptions,
    }),
  }),
);

const mockApplyObjectFilterDropdownFilterValue = jest.fn();

jest.mock(
  '@/object-record/object-filter-dropdown/hooks/useApplyObjectFilterDropdownFilterValue',
  () => ({
    useApplyObjectFilterDropdownFilterValue: () => ({
      applyObjectFilterDropdownFilterValue:
        mockApplyObjectFilterDropdownFilterValue,
    }),
  }),
);

const INSTANCE_ID = 'object-filter-dropdown-option-select-test';

const opportunity = getMockObjectMetadataItemOrThrow('opportunity');

const relationField = opportunity.fields.find(
  (field) => field.type === FieldMetadataType.RELATION,
);

const selectField = opportunity.fields.find(
  (field) =>
    field.type === FieldMetadataType.SELECT && (field.options?.length ?? 0) > 0,
);

if (!relationField || !selectField) {
  throw new Error('Missing relation or select field in opportunity mock');
}

const relationToSelectFilter: RecordFilter = {
  id: 'relation-select-filter',
  fieldMetadataId: relationField.id,
  relationTargetFieldMetadataId: selectField.id,
  type: FieldMetadataType.SELECT,
  operand: ViewFilterOperand.IS,
  value: '',
  displayValue: '',
  label: `${relationField.label} → ${selectField.label}`,
};

const BaseWrapper = getJestMetadataAndApolloMocksWrapper({ apolloMocks: [] });

const Seed = ({
  recordFilter,
  children,
}: {
  recordFilter: RecordFilter;
  children: React.ReactNode;
}) => {
  const setFieldMetadataItemIdUsedInDropdown = useSetAtomComponentState(
    fieldMetadataItemIdUsedInDropdownComponentState,
  );
  const setObjectFilterDropdownCurrentRecordFilter = useSetAtomComponentState(
    objectFilterDropdownCurrentRecordFilterComponentState,
  );

  const [isSeeded, setIsSeeded] = useState(false);

  useEffect(() => {
    setFieldMetadataItemIdUsedInDropdown(recordFilter.fieldMetadataId);
    setObjectFilterDropdownCurrentRecordFilter(recordFilter);
    setIsSeeded(true);
  }, [
    recordFilter,
    setFieldMetadataItemIdUsedInDropdown,
    setObjectFilterDropdownCurrentRecordFilter,
  ]);

  return isSeeded ? <>{children}</> : null;
};

const Wrapper = ({ recordFilter }: { recordFilter: RecordFilter }) => (
  <BaseWrapper>
    <ObjectFilterDropdownComponentInstanceContext.Provider
      value={{ instanceId: INSTANCE_ID }}
    >
      <Seed recordFilter={recordFilter}>
        <DropdownRoot dropdownId="option-select-test" type="picker">
          <Dropdown.Trigger>Open filter</Dropdown.Trigger>
          <Dropdown.Content aria-label="Filter value">
            <ObjectFilterDropdownOptionSelect />
          </Dropdown.Content>
        </DropdownRoot>
      </Seed>
    </ObjectFilterDropdownComponentInstanceContext.Provider>
  </BaseWrapper>
);

const renderOpenOptionSelect = async (recordFilter: RecordFilter) => {
  const user = userEvent.setup();
  const renderResult = render(<Wrapper recordFilter={recordFilter} />);

  await user.click(await screen.findByText('Open filter'));

  return { ...renderResult, user };
};

describe('ObjectFilterDropdownOptionSelect', () => {
  beforeEach(() => {
    mockApplyObjectFilterDropdownFilterValue.mockClear();
  });

  it('renders the relation target field options for a relation-traversal filter', async () => {
    const { findByText, getByText } = await renderOpenOptionSelect(
      relationToSelectFilter,
    );

    const [firstOption, ...otherOptions] = selectField.options ?? [];

    await findByText(firstOption.label);

    for (const option of otherOptions) {
      expect(getByText(option.label)).toBeInTheDocument();
    }
  });

  it('hides inactive options unless the filter already selects them', async () => {
    mockSourceFieldSelectOptions = [
      { id: '1', label: 'Active', value: 'ACTIVE', color: 'blue', position: 0 },
      {
        id: '2',
        label: 'Inactive',
        value: 'INACTIVE',
        color: 'red',
        position: 1,
        isActive: false,
      },
      {
        id: '3',
        label: 'Inactive selected',
        value: 'INACTIVE_SELECTED',
        color: 'green',
        position: 2,
        isActive: false,
      },
    ];

    const { findByText, getByText, queryByText } = await renderOpenOptionSelect(
      {
        id: 'select-filter',
        fieldMetadataId: selectField.id,
        type: FieldMetadataType.SELECT,
        operand: ViewFilterOperand.IS,
        value: JSON.stringify(['INACTIVE_SELECTED']),
        displayValue: 'Inactive selected',
        label: selectField.label,
      },
    );

    await findByText('Active');

    expect(getByText('Inactive selected')).toBeInTheDocument();
    expect(queryByText('Inactive')).not.toBeInTheDocument();
  });

  it('ticks the highlighted option with the keyboard', async () => {
    mockSourceFieldSelectOptions = [
      { id: '1', label: 'Open', value: 'OPEN', color: 'blue', position: 0 },
      { id: '2', label: 'Won', value: 'WON', color: 'green', position: 1 },
    ];

    const { user } = await renderOpenOptionSelect({
      id: 'select-filter',
      fieldMetadataId: selectField.id,
      type: FieldMetadataType.SELECT,
      operand: ViewFilterOperand.IS,
      value: JSON.stringify(['OPEN']),
      displayValue: 'Open',
      label: selectField.label,
    });

    await screen.findByRole('option', { name: 'Won' });
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');

    expect(mockApplyObjectFilterDropdownFilterValue).toHaveBeenCalledWith(
      JSON.stringify(['OPEN', 'WON']),
      'Open, Won',
    );
  });
});
