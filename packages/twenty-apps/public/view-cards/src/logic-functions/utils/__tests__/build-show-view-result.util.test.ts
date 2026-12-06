import { describe, expect, it } from 'vitest';

import { type ViewCardColumn } from 'src/front-components/types/view-card-column.type';
import { type ViewCardField } from 'src/front-components/types/view-card-field.type';
import { buildShowViewResult } from 'src/logic-functions/utils/build-show-view-result.util';

const buildColumn = ({
  isLabelIdentifier = false,
  ...field
}: Pick<ViewCardField, 'name' | 'label' | 'type'> &
  Partial<ViewCardField> & {
    isLabelIdentifier?: boolean;
  }): ViewCardColumn => ({
  field: {
    id: field.name,
    options: [],
    settings: undefined,
    relationTarget: undefined,
    ...field,
  },
  width: 100,
  isLabelIdentifier,
});

const buildData = (columns: ViewCardColumn[]) => ({
  viewId: 'view-id',
  viewName: 'All people',
  objectNameSingular: 'person',
  objectNamePlural: 'people',
  objectLabelPlural: 'People',
  columns,
  records: [
    {
      id: 'person-1',
      name: { firstName: 'Ada', lastName: 'Lovelace' },
      jobTitle: 'CTO',
      stage: 'LEAD',
      isVip: true,
      city: '',
    },
  ],
  totalCount: 42,
});

describe('buildShowViewResult', () => {
  it('describes the records as the card displays them, leaving empty cells out', () => {
    expect(
      buildShowViewResult(
        buildData([
          buildColumn({
            name: 'name',
            label: 'Name',
            type: 'FULL_NAME',
            isLabelIdentifier: true,
          }),
          buildColumn({ name: 'jobTitle', label: 'Job Title', type: 'TEXT' }),
          buildColumn({
            name: 'stage',
            label: 'Stage',
            type: 'SELECT',
            options: [{ value: 'LEAD', label: 'Lead', color: 'blue' }],
          }),
          buildColumn({ name: 'isVip', label: 'VIP', type: 'BOOLEAN' }),
          buildColumn({ name: 'city', label: 'City', type: 'TEXT' }),
        ]),
      ),
    ).toEqual({
      viewName: 'All people',
      objectLabelPlural: 'People',
      totalCount: 42,
      columns: ['Name', 'Job Title', 'Stage', 'VIP', 'City'],
      records: [
        {
          id: 'person-1',
          values: {
            Name: 'Ada Lovelace',
            'Job Title': 'CTO',
            Stage: 'Lead',
            VIP: 'Yes',
          },
        },
      ],
    });
  });

  it('keeps the first eight columns of a wide view', () => {
    const columns = Array.from({ length: 12 }, (_, index) =>
      buildColumn({
        name: `field${index}`,
        label: `Field ${index}`,
        type: 'TEXT',
      }),
    );

    expect(buildShowViewResult(buildData(columns)).columns).toEqual(
      columns.slice(0, 8).map((column) => column.field.label),
    );
  });
});
