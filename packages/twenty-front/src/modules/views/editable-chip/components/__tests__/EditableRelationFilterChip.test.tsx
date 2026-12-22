import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import { type ReactNode } from 'react';
import { ViewFilterOperand } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { EditableRelationFilterChip } from '@/views/editable-chip/components/EditableRelationFilterChip';
import { FieldMetadataType } from '~/generated-metadata/graphql';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const morphRelationFieldMetadataItem = getMockObjectMetadataItemOrThrow(
  'timelineActivity',
).fields.find((field) => field.type === FieldMetadataType.MORPH_RELATION);

if (!isDefined(morphRelationFieldMetadataItem)) {
  throw new Error('Missing morph relation field on timelineActivity');
}

const companyRelationFieldMetadataItem = getMockObjectMetadataItemOrThrow(
  'opportunity',
).fields.find((field) => field.name === 'company');

if (!isDefined(companyRelationFieldMetadataItem)) {
  throw new Error('Missing company relation field on opportunity');
}

const currentRecordFilter: RecordFilter = {
  id: 'record-filter-current-record',
  fieldMetadataId: companyRelationFieldMetadataItem.id,
  operand: ViewFilterOperand.IS,
  value: JSON.stringify({
    selectedRecordIds: [],
    isCurrentRecordSelected: true,
  }),
  displayValue: JSON.stringify({
    selectedRecordIds: [],
    isCurrentRecordSelected: true,
  }),
  type: 'RELATION',
  label: companyRelationFieldMetadataItem.label,
};

const morphRecordFilter: RecordFilter = {
  id: 'record-filter-morph',
  fieldMetadataId: morphRelationFieldMetadataItem.id,
  operand: ViewFilterOperand.IS_NOT_EMPTY,
  value: '',
  displayValue: '',
  type: 'RELATION',
  label: morphRelationFieldMetadataItem.label,
};

const JestMetadataAndApolloMocksWrapper = getJestMetadataAndApolloMocksWrapper({
  apolloMocks: [],
});

const Wrapper = ({ children }: { children: ReactNode }) => (
  <I18nProvider i18n={i18n}>
    <JestMetadataAndApolloMocksWrapper>
      {children}
    </JestMetadataAndApolloMocksWrapper>
  </I18nProvider>
);

describe('EditableRelationFilterChip', () => {
  it('should render a filter on a morph relation field', () => {
    render(
      <EditableRelationFilterChip
        recordFilter={morphRecordFilter}
        isEditorOpen={false}
        onClick={jest.fn()}
        onRemove={jest.fn()}
      />,
      {
        wrapper: Wrapper,
      },
    );

    expect(
      screen.getByText(morphRelationFieldMetadataItem.label),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'is not empty' }),
    ).toBeInTheDocument();
  });

  it('should render a current record filter as This record', () => {
    render(
      <EditableRelationFilterChip
        recordFilter={currentRecordFilter}
        isEditorOpen={false}
        onClick={jest.fn()}
        onRemove={jest.fn()}
      />,
      {
        wrapper: Wrapper,
      },
    );

    expect(screen.getByText(/This record/)).toBeInTheDocument();
    expect(
      screen.queryByText(/isCurrentRecordSelected/),
    ).not.toBeInTheDocument();
  });

  it('should name the related field a filter goes through', () => {
    render(
      <EditableRelationFilterChip
        recordFilter={{ ...currentRecordFilter, label: 'Company → Created by' }}
        isEditorOpen={false}
        onClick={jest.fn()}
        onRemove={jest.fn()}
      />,
      { wrapper: Wrapper },
    );

    expect(
      screen.getByRole('button', { name: 'Company → Created by' }),
    ).toBeInTheDocument();
  });

  it('should not show a leftover value once the condition is "is empty"', () => {
    render(
      <EditableRelationFilterChip
        recordFilter={{
          ...currentRecordFilter,
          operand: ViewFilterOperand.IS_EMPTY,
          value: JSON.stringify({ selectedRecordIds: ['company-id'] }),
        }}
        isEditorOpen={false}
        onClick={jest.fn()}
        onRemove={jest.fn()}
      />,
      { wrapper: Wrapper },
    );

    expect(
      screen.getByRole('button', { name: 'is empty' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
  });
});
