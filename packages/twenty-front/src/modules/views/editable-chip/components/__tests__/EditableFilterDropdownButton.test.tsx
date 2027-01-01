import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ViewFilterOperand } from 'twenty-shared/types';
import { getFilterTypeFromFieldType, isDefined } from 'twenty-shared/utils';

import { ObjectFilterDropdownComponentInstanceContext } from '@/object-record/object-filter-dropdown/states/contexts/ObjectFilterDropdownComponentInstanceContext';
import { useUpsertRecordFilter } from '@/object-record/record-filter/hooks/useUpsertRecordFilter';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import {
  RecordIndexContextProvider,
  type RecordIndexContextValue,
} from '@/object-record/record-index/contexts/RecordIndexContext';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { EditableFilterDropdownButton } from '@/views/editable-chip/components/EditableFilterDropdownButton';
import { ViewBarDetailsAddFilterButton } from '@/views/components/ViewBarDetailsAddFilterButton';
import { getEditableChipObjectFilterDropdownComponentInstanceId } from '@/views/editable-chip/utils/getEditableChipObjectFilterDropdownComponentInstanceId';
import { useStartRecordFilterInViewBar } from '@/views/hooks/useStartRecordFilterInViewBar';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

jest.mock(
  '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownDateTimeInput',
  () => ({ ObjectFilterDropdownDateTimeInput: () => <div>Calendar</div> }),
);
jest.mock(
  '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownDateInput',
  () => ({ ObjectFilterDropdownDateInput: () => <div>Calendar</div> }),
);

const opportunity = getMockObjectMetadataItemOrThrow('opportunity');

const filterFields = ['stage', 'amount', 'name', 'closeDate', 'deletedAt'].map(
  (fieldName) =>
    getMockFieldMetadataItemOrThrow({
      objectMetadataItem: opportunity,
      fieldName,
    }),
);

const buildSavedFilter = ({
  fieldName,
  subFieldName,
  value,
}: Pick<RecordFilter, 'subFieldName' | 'value'> & {
  fieldName: string;
}): RecordFilter => {
  const { id, label, type } = getMockFieldMetadataItemOrThrow({
    objectMetadataItem: opportunity,
    fieldName,
  });

  return {
    id: `saved-${subFieldName}`,
    fieldMetadataId: id,
    label,
    type: getFilterTypeFromFieldType(type),
    subFieldName,
    operand: ViewFilterOperand.IS,
    value,
    displayValue: value,
  };
};

const savedFilters: RecordFilter[] = [
  buildSavedFilter({
    fieldName: 'createdBy',
    subFieldName: 'source',
    value: '["EMAIL"]',
  }),
  buildSavedFilter({
    fieldName: 'amount',
    subFieldName: 'currencyCode',
    value: '["EUR"]',
  }),
  {
    ...buildSavedFilter({
      fieldName: 'deletedAt',
      subFieldName: undefined,
      value: '',
    }),
    id: 'see-deleted-records',
    operand: ViewFilterOperand.IS_NOT_EMPTY,
  },
  buildSavedFilter({
    fieldName: 'createdBy',
    subFieldName: 'workspaceMemberId',
    value: '{"isCurrentWorkspaceMemberSelected":true,"selectedRecordIds":[]}',
  }),
  {
    ...buildSavedFilter({
      fieldName: 'company',
      subFieldName: undefined,
      value: '10',
    }),
    id: 'company-employees',
    label: 'Company → Employees',
    type: 'NUMBER',
    relationTargetFieldMetadataId: 'employees-field-id',
  },
];

const FilterBar = () => {
  const { upsertRecordFilter } = useUpsertRecordFilter();
  const { startRecordFilterInViewBar } = useStartRecordFilterInViewBar();
  const currentRecordFilters = useAtomComponentStateValue(
    currentRecordFiltersComponentState,
  );

  return (
    <>
      <div onMouseDown={(event) => event.preventDefault()}>Table</div>
      {filterFields.map((field) => (
        <button
          key={field.id}
          onClick={() =>
            startRecordFilterInViewBar({ fieldMetadataItem: field })
          }
        >
          {`Add ${field.label}`}
        </button>
      ))}
      {savedFilters.map((savedFilter) => (
        <button
          key={savedFilter.id}
          onClick={() => upsertRecordFilter(savedFilter)}
        >
          {`Load ${savedFilter.subFieldName ?? savedFilter.id}`}
        </button>
      ))}
      {currentRecordFilters.map((recordFilter) => (
        <ObjectFilterDropdownComponentInstanceContext.Provider
          key={recordFilter.id}
          value={{
            instanceId: getEditableChipObjectFilterDropdownComponentInstanceId({
              recordFilterId: recordFilter.id,
            }),
          }}
        >
          <EditableFilterDropdownButton recordFilter={recordFilter} />
        </ObjectFilterDropdownComponentInstanceContext.Provider>
      ))}
      <ViewBarDetailsAddFilterButton />
    </>
  );
};

const renderFilterBar = () => {
  const Wrapper = getJestMetadataAndApolloMocksWrapper({ apolloMocks: [] });

  render(
    <I18nProvider i18n={i18n}>
      <Wrapper>
        <RecordIndexContextProvider
          value={
            {
              objectMetadataItem: opportunity,
              recordIndexId: 'record-index',
            } as RecordIndexContextValue
          }
        >
          <MemoryRouter initialEntries={[`/objects/${opportunity.namePlural}`]}>
            <Routes>
              <Route
                path="/objects/:objectNamePlural"
                element={<FilterBar />}
              />
            </Routes>
          </MemoryRouter>
        </RecordIndexContextProvider>
      </Wrapper>
    </I18nProvider>,
  );

  return userEvent.setup();
};

describe('EditableFilterDropdownButton', () => {
  beforeAll(() => {
    Element.prototype.scrollIntoView = jest.fn();
  });

  it('keeps an empty filter when its condition no longer needs a value', async () => {
    const user = renderFilterBar();

    await user.click(await screen.findByRole('button', { name: 'Add Stage' }));
    await user.click(await screen.findByRole('button', { name: 'is' }));
    await user.click(await screen.findByRole('option', { name: 'Is empty' }));

    expect(
      await screen.findByRole('button', { name: 'is empty' }),
    ).toBeVisible();
  });

  it('keeps an empty filter when its field changes to one typed in place', async () => {
    const user = renderFilterBar();

    await user.click(await screen.findByRole('button', { name: 'Add Stage' }));
    await user.click(await screen.findByRole('button', { name: 'Stage' }));
    await user.click(await screen.findByRole('option', { name: 'Name' }));

    expect(await screen.findByLabelText('Name value')).toBeVisible();
    expect(screen.queryByRole('group', { name: 'Stage filter' })).toBeNull();
  });

  it('does not tick the relation of a filter on one of its fields', async () => {
    const user = renderFilterBar();

    await user.click(
      await screen.findByRole('button', { name: 'Load company-employees' }),
    );
    await user.click(
      await screen.findByRole('button', { name: 'Company → Employees' }),
    );

    expect(
      await screen.findByRole('option', { name: 'Company' }),
    ).toHaveAttribute('aria-selected', 'false');
  });

  it('opens the calendar under the chip when a member field changes to a date', async () => {
    const getBoundingClientRect = jest
      .spyOn(Element.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: Element) {
        return this.isConnected && isDefined(this.closest('[role="group"]'))
          ? new DOMRect(200, 80, 100, 24)
          : new DOMRect();
      });
    const user = renderFilterBar();

    await user.click(
      await screen.findByRole('button', { name: 'Load workspaceMemberId' }),
    );
    await user.click(await screen.findByRole('button', { name: 'Created by' }));
    await user.click(await screen.findByRole('option', { name: 'Close date' }));

    expect(await screen.findByText('Calendar')).toBeVisible();
    await waitFor(() =>
      expect(
        screen.getByRole('dialog', { name: 'Close date filter value' })
          .parentElement?.style.transform,
      ).toMatch(/^translate\(200px/),
    );

    getBoundingClientRect.mockRestore();
  });

  it.each([
    { segment: 'Amount', option: 'Amount' },
    { segment: 'Greater than or equal', option: 'Greater than or equal' },
  ])(
    'closes the menu when the current $option is picked again',
    async ({ segment, option }) => {
      const user = renderFilterBar();

      await user.click(
        await screen.findByRole('button', { name: 'Add Amount' }),
      );
      await user.type(await screen.findByLabelText('Amount value'), '100');
      await user.click(screen.getByRole('button', { name: segment }));
      await user.click(await screen.findByRole('option', { name: option }));

      await waitFor(() => expect(screen.queryByRole('option')).toBeNull());
      expect(screen.getByLabelText('Amount value')).toHaveValue('100');
    },
  );

  it('marks only the segment whose menu is open as expanded', async () => {
    const user = renderFilterBar();

    await user.click(await screen.findByRole('button', { name: 'Add Stage' }));

    const fieldSegment = await screen.findByRole('button', { name: 'Stage' });
    const operandSegment = screen.getByRole('button', { name: 'is' });

    await user.click(operandSegment);

    await waitFor(() =>
      expect(operandSegment).toHaveAttribute('aria-expanded', 'true'),
    );
    expect(fieldSegment).toHaveAttribute('aria-expanded', 'false');

    await user.click(fieldSegment);

    await waitFor(() =>
      expect(fieldSegment).toHaveAttribute('aria-expanded', 'true'),
    );
    expect(operandSegment).toHaveAttribute('aria-expanded', 'false');
  });

  it('removes an empty filter when its menu is dismissed from outside', async () => {
    const user = renderFilterBar();

    await user.click(await screen.findByRole('button', { name: 'Add Name' }));
    await user.click(await screen.findByRole('button', { name: 'contains' }));
    await screen.findByRole('option', { name: 'Is empty' });
    await user.click(document.body);

    await waitFor(() =>
      expect(screen.queryByRole('group', { name: 'Name filter' })).toBeNull(),
    );
  });

  it('returns the focus to the pressed condition when its menu is escaped', async () => {
    const user = renderFilterBar();

    await user.click(await screen.findByRole('button', { name: 'Add Name' }));
    await user.type(await screen.findByLabelText('Name value'), 'Acme');
    await user.click(screen.getByRole('button', { name: 'contains' }));
    await screen.findByRole('option', { name: 'Contains' });
    await user.keyboard('{Escape}');

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'contains' })).toHaveFocus(),
    );
  });

  it('does not hand the focus to another value when a filter is added', async () => {
    const user = renderFilterBar();

    await user.click(await screen.findByRole('button', { name: 'Add Name' }));
    await user.type(await screen.findByLabelText('Name value'), 'Acme');
    await user.click(screen.getByRole('button', { name: 'contains' }));
    await user.click(
      await screen.findByRole('option', { name: "Doesn't contain" }),
    );
    await waitFor(() => expect(screen.queryByRole('option')).toBeNull());
    await user.click(screen.getByLabelText('Name value'));

    await user.click(screen.getByRole('button', { name: 'Add filter' }));
    await user.click(await screen.findByRole('option', { name: 'Stage' }));

    expect(
      await screen.findByRole('group', { name: 'Stage filter' }),
    ).toBeVisible();
    await waitFor(() =>
      expect(screen.getByLabelText('Name value')).not.toHaveFocus(),
    );
  });

  it('leaves the value when a table cancels the press outside', async () => {
    const user = renderFilterBar();

    await user.click(await screen.findByRole('button', { name: 'Add Name' }));
    await user.type(await screen.findByLabelText('Name value'), 'Acme');
    await user.click(screen.getByText('Table'));

    expect(screen.getByLabelText('Name value')).not.toHaveFocus();

    await user.clear(screen.getByLabelText('Name value'));
    await user.click(screen.getByText('Table'));

    await waitFor(() =>
      expect(screen.queryByRole('group', { name: 'Name filter' })).toBeNull(),
    );
  });

  it('focuses the existing currency filter instead of adding another one', async () => {
    const user = renderFilterBar();

    await user.click(await screen.findByRole('button', { name: 'Add Amount' }));
    await user.type(await screen.findByLabelText('Amount value'), '100');
    await user.click(screen.getByRole('button', { name: 'Add Amount' }));

    expect(
      screen.getAllByRole('group', { name: 'Amount filter' }),
    ).toHaveLength(1);
    expect(screen.getByLabelText('Amount value')).toHaveFocus();
  });

  it('opens the condition menu when the existing filter takes no value', async () => {
    const user = renderFilterBar();

    await user.click(await screen.findByRole('button', { name: 'Add Stage' }));
    await user.click(await screen.findByRole('button', { name: 'is' }));
    await user.click(await screen.findByRole('option', { name: 'Is empty' }));
    await waitFor(() => expect(screen.queryByRole('option')).toBeNull());

    await user.click(screen.getByRole('button', { name: 'Add Stage' }));

    expect(
      await screen.findByRole('option', { name: 'Is empty' }),
    ).toBeVisible();
  });

  it.each([
    {
      subFieldName: 'source',
      label: 'Email',
      option: 'API',
      expected: 'API, Email',
    },
    {
      subFieldName: 'currencyCode',
      label: 'Euro (EUR)',
      option: 'United States dollar (USD)',
      expected: 'Euro (EUR), United States dollar (USD)',
    },
  ])(
    'picks the $subFieldName of a saved filter from a list',
    async ({ subFieldName, label, option, expected }) => {
      const user = renderFilterBar();

      await user.click(
        await screen.findByRole('button', { name: `Load ${subFieldName}` }),
      );
      await user.click(await screen.findByRole('button', { name: label }));
      await user.click(await screen.findByText(option));

      expect(
        await screen.findByRole('button', { name: expected }),
      ).toBeVisible();
    },
  );

  it('names the member of a saved filter', async () => {
    const user = renderFilterBar();

    await user.click(
      await screen.findByRole('button', { name: 'Load workspaceMemberId' }),
    );

    expect(await screen.findByRole('button', { name: 'Me' })).toBeVisible();
  });

  it('opens the calendar when a date condition starts needing a date', async () => {
    const user = renderFilterBar();

    await user.click(
      await screen.findByRole('button', { name: 'Add Close date' }),
    );
    await user.click(
      within(
        await screen.findByRole('group', { name: 'Close date filter' }),
      ).getAllByRole('button')[1],
    );
    await user.click(await screen.findByRole('option', { name: 'Is in past' }));
    await waitFor(() => expect(screen.queryByText('Calendar')).toBeNull());

    await user.click(screen.getByRole('button', { name: 'is in past' }));
    await user.click(await screen.findByRole('option', { name: 'Is before' }));

    expect(await screen.findByText('Calendar')).toBeVisible();
  });

  it('keeps an empty filter when Shift+Tab moves to its condition', async () => {
    const user = renderFilterBar();

    await user.click(await screen.findByRole('button', { name: 'Add Name' }));
    await waitFor(() =>
      expect(screen.getByLabelText('Name value')).toHaveFocus(),
    );
    await user.tab({ shift: true });

    expect(screen.getByRole('button', { name: 'contains' })).toHaveFocus();

    await user.click(screen.getByText('Table'));
    await user.click(document.body);

    await waitFor(() =>
      expect(screen.queryByRole('group', { name: 'Name filter' })).toBeNull(),
    );
  });

  it('keeps an empty filter when the browser tab loses focus', async () => {
    const user = renderFilterBar();

    await user.click(await screen.findByRole('button', { name: 'Add Name' }));

    const input = await screen.findByLabelText('Name value');
    await waitFor(() => expect(input).toHaveFocus());
    fireEvent.blur(input);

    expect(screen.getByRole('group', { name: 'Name filter' })).toBeVisible();
  });

  it('keeps an empty filter until the press on Add filter is released', async () => {
    const user = renderFilterBar();

    await user.click(await screen.findByRole('button', { name: 'Add Name' }));
    await waitFor(() =>
      expect(screen.getByLabelText('Name value')).toHaveFocus(),
    );

    const addFilterButton = screen.getByRole('button', { name: 'Add filter' });
    await user.pointer({ keys: '[MouseLeft>]', target: addFilterButton });

    expect(screen.getByRole('group', { name: 'Name filter' })).toBeVisible();

    await user.pointer({ keys: '[/MouseLeft]', target: addFilterButton });

    expect(await screen.findByRole('option', { name: 'Stage' })).toBeVisible();
    await waitFor(() =>
      expect(screen.queryByRole('group', { name: 'Name filter' })).toBeNull(),
    );
  });

  it('adds its own filter on the deletion date while deleted records are shown', async () => {
    const user = renderFilterBar();

    await user.click(
      await screen.findByRole('button', { name: 'Load see-deleted-records' }),
    );
    await user.click(
      screen.getByRole('button', { name: /^Add (Deleted at|Deletion date)$/ }),
    );

    expect(await screen.findByText('Calendar')).toBeVisible();
    expect(screen.getAllByRole('group', { name: /^Delet/ })).toHaveLength(2);
  });
});
