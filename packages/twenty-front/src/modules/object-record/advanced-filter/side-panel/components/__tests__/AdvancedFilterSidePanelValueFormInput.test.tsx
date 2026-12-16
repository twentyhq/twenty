import { render, waitFor } from '@testing-library/react';
import { useEffect, useState } from 'react';

import { isManyToOneRelationField } from '@/object-metadata/utils/isManyToOneRelationField';
import { AdvancedFilterSidePanelValueFormInput } from '@/object-record/advanced-filter/side-panel/components/AdvancedFilterSidePanelValueFormInput';
import { AdvancedFilterContext } from '@/object-record/advanced-filter/states/context/AdvancedFilterContext';
import { getAdvancedFilterObjectFilterDropdownComponentInstanceId } from '@/object-record/advanced-filter/utils/getAdvancedFilterObjectFilterDropdownComponentInstanceId';
import { ObjectFilterDropdownComponentInstanceContext } from '@/object-record/object-filter-dropdown/states/contexts/ObjectFilterDropdownComponentInstanceContext';
import { fieldMetadataItemIdUsedInDropdownComponentState } from '@/object-record/object-filter-dropdown/states/fieldMetadataItemIdUsedInDropdownComponentState';
import { RecordFiltersComponentInstanceContext } from '@/object-record/record-filter/states/context/RecordFiltersComponentInstanceContext';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { FieldMetadataType, ViewFilterOperand } from 'twenty-shared/types';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';

jest.mock('@/object-record/record-field/ui/components/FormFieldInput', () => ({
  FormFieldInput: () => <div data-testid="form-field-input" />,
}));

jest.mock(
  '@/object-record/record-field/ui/form-types/components/FormMultiSelectFieldInput',
  () => ({
    FormMultiSelectFieldInput: ({
      options,
    }: {
      options: { value: string }[];
    }) => <div data-testid="multiselect-options-count">{options.length}</div>,
  }),
);

jest.mock(
  '@/object-record/record-field/ui/form-types/components/FormRelationFilterValueInput',
  () => ({
    FormRelationFilterValueInput: ({
      objectNameSingular,
    }: {
      objectNameSingular: string;
    }) => <div data-testid="relation-filter-input">{objectNameSingular}</div>,
  }),
);

const INSTANCE_ID = 'advanced-filter-value-test';
const FILTER_ID = 'relation-select-filter';

const opportunity = getMockObjectMetadataItemOrThrow('opportunity');

const relationField = opportunity.fields.find(
  (field) => field.type === FieldMetadataType.RELATION,
);

const selectField = opportunity.fields.find(
  (field) =>
    field.type === FieldMetadataType.SELECT && (field.options?.length ?? 0) > 0,
);

const workspaceMemberRelationField = opportunity.fields.find(
  (field) =>
    isManyToOneRelationField(field) &&
    field.relation.targetObjectMetadata.nameSingular === 'workspaceMember',
);

const nonWorkspaceMemberRelationField = opportunity.fields.find(
  (field) =>
    isManyToOneRelationField(field) &&
    field.relation.targetObjectMetadata.nameSingular !== 'workspaceMember',
);

if (
  !relationField ||
  !selectField ||
  !workspaceMemberRelationField ||
  !nonWorkspaceMemberRelationField
) {
  throw new Error('Missing expected fields in opportunity mock');
}

const relationToSelectFilter: RecordFilter = {
  id: FILTER_ID,
  fieldMetadataId: relationField.id,
  relationTargetFieldMetadataId: selectField.id,
  type: FieldMetadataType.SELECT,
  operand: ViewFilterOperand.IS,
  value: '',
  displayValue: '',
  label: `${relationField.label} → ${selectField.label}`,
};

const workspaceMemberRelationFilter: RecordFilter = {
  id: FILTER_ID,
  fieldMetadataId: workspaceMemberRelationField.id,
  relationTargetFieldMetadataId: null,
  type: FieldMetadataType.RELATION,
  operand: ViewFilterOperand.IS,
  value: '',
  displayValue: '',
  label: workspaceMemberRelationField.label,
};

const nonWorkspaceMemberRelationFilter: RecordFilter = {
  id: FILTER_ID,
  fieldMetadataId: nonWorkspaceMemberRelationField.id,
  relationTargetFieldMetadataId: null,
  type: FieldMetadataType.RELATION,
  operand: ViewFilterOperand.IS,
  value: '',
  displayValue: '',
  label: nonWorkspaceMemberRelationField.label,
};

const BaseWrapper = getJestMetadataAndApolloMocksWrapper({ apolloMocks: [] });

const Seed = ({
  recordFilter,
  dropdownFieldMetadataId,
  children,
}: {
  recordFilter: RecordFilter;
  dropdownFieldMetadataId: string;
  children: React.ReactNode;
}) => {
  const setCurrentRecordFilters = useSetAtomComponentState(
    currentRecordFiltersComponentState,
  );
  const setFieldMetadataItemIdUsedInDropdown = useSetAtomComponentState(
    fieldMetadataItemIdUsedInDropdownComponentState,
    getAdvancedFilterObjectFilterDropdownComponentInstanceId(FILTER_ID),
  );

  const [isSeeded, setIsSeeded] = useState(false);

  useEffect(() => {
    setCurrentRecordFilters([recordFilter]);
    setFieldMetadataItemIdUsedInDropdown(dropdownFieldMetadataId);
    setIsSeeded(true);
  }, [
    recordFilter,
    dropdownFieldMetadataId,
    setCurrentRecordFilters,
    setFieldMetadataItemIdUsedInDropdown,
  ]);

  return isSeeded ? <>{children}</> : null;
};

const renderValueInput = ({
  recordFilter,
  dropdownFieldMetadataId,
  shouldOfferRecordEntryForEveryRelation,
}: {
  recordFilter: RecordFilter;
  dropdownFieldMetadataId: string;
  shouldOfferRecordEntryForEveryRelation?: boolean;
}) => {
  return render(
    <BaseWrapper>
      <AdvancedFilterContext.Provider
        value={{
          objectMetadataItem: opportunity,
          isWorkflowFindRecords: false,
          shouldOfferRecordEntryForEveryRelation,
        }}
      >
        <RecordFiltersComponentInstanceContext.Provider
          value={{ instanceId: INSTANCE_ID }}
        >
          <ObjectFilterDropdownComponentInstanceContext.Provider
            value={{
              instanceId:
                getAdvancedFilterObjectFilterDropdownComponentInstanceId(
                  FILTER_ID,
                ),
            }}
          >
            <Seed
              recordFilter={recordFilter}
              dropdownFieldMetadataId={dropdownFieldMetadataId}
            >
              <AdvancedFilterSidePanelValueFormInput
                recordFilterId={FILTER_ID}
              />
            </Seed>
          </ObjectFilterDropdownComponentInstanceContext.Provider>
        </RecordFiltersComponentInstanceContext.Provider>
      </AdvancedFilterContext.Provider>
    </BaseWrapper>,
  );
};

describe('AdvancedFilterSidePanelValueFormInput', () => {
  it('resolves select options from the relation target field for a relation-traversal filter', async () => {
    const { getByTestId } = renderValueInput({
      recordFilter: relationToSelectFilter,
      dropdownFieldMetadataId: relationField.id,
    });

    await waitFor(() => {
      expect(getByTestId('multiselect-options-count').textContent).toBe(
        String(selectField.options?.length),
      );
    });
  });

  it('renders the workspace member "Me" picker for a direct relation-to-workspaceMember filter', async () => {
    const { getByTestId } = renderValueInput({
      recordFilter: workspaceMemberRelationFilter,
      dropdownFieldMetadataId: workspaceMemberRelationField.id,
    });

    await waitFor(() => {
      expect(getByTestId('relation-filter-input').textContent).toBe(
        'workspaceMember',
      );
    });
  });

  it('falls through to the generic field input for a direct relation to a non-workspaceMember object', async () => {
    const { getByTestId, queryByTestId } = renderValueInput({
      recordFilter: nonWorkspaceMemberRelationFilter,
      dropdownFieldMetadataId: nonWorkspaceMemberRelationField.id,
    });

    await waitFor(() => {
      expect(getByTestId('form-field-input')).toBeInTheDocument();
    });
    expect(queryByTestId('relation-filter-input')).not.toBeInTheDocument();
  });

  it('renders the relation picker of the target object for a direct relation to another object on dashboard chart filters', async () => {
    const { getByTestId, queryByTestId } = renderValueInput({
      recordFilter: nonWorkspaceMemberRelationFilter,
      dropdownFieldMetadataId: nonWorkspaceMemberRelationField.id,
      shouldOfferRecordEntryForEveryRelation: true,
    });

    await waitFor(() => {
      expect(getByTestId('relation-filter-input').textContent).toBe(
        nonWorkspaceMemberRelationField.relation?.targetObjectMetadata
          .nameSingular,
      );
    });
    expect(queryByTestId('form-field-input')).not.toBeInTheDocument();
  });
});
