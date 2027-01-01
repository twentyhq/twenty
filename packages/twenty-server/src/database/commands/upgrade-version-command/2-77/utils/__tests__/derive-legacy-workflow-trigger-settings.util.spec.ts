import { FieldMetadataType, RelationType } from 'twenty-shared/types';

import {
  deriveLegacyWorkflowTriggerSettings,
  type LegacyWorkflowTriggerFieldRow,
} from 'src/database/commands/upgrade-version-command/2-77/utils/derive-legacy-workflow-trigger-settings.util';

const buildFieldRow = (
  fieldRow: Pick<LegacyWorkflowTriggerFieldRow, 'id' | 'name'> &
    Partial<LegacyWorkflowTriggerFieldRow>,
): LegacyWorkflowTriggerFieldRow => ({
  objectMetadataId: 'person-object',
  type: FieldMetadataType.TEXT,
  universalIdentifier: `${fieldRow.id}-universal`,
  relationType: null,
  relationTargetObjectMetadataId: null,
  isActive: true,
  ...fieldRow,
});

const FIELD_ROWS = [
  buildFieldRow({ id: 'name-field', name: 'name' }),
  buildFieldRow({
    id: 'company-field',
    name: 'company',
    type: FieldMetadataType.RELATION,
    relationType: RelationType.MANY_TO_ONE,
    relationTargetObjectMetadataId: 'company-object',
  }),
  buildFieldRow({
    id: 'notes-field',
    name: 'notes',
    type: FieldMetadataType.RELATION,
    relationType: RelationType.ONE_TO_MANY,
    relationTargetObjectMetadataId: 'note-object',
  }),
];

const derive = (settings: Record<string, unknown>) =>
  deriveLegacyWorkflowTriggerSettings({
    type: 'DATABASE_EVENT',
    settings,
    findObject: () => ({
      id: 'person-object',
      fieldRows: FIELD_ROWS,
      conditionFields: [],
    }),
    isExistingEvent: () => false,
  });

describe('deriveLegacyWorkflowTriggerSettings', () => {
  it.each([
    [['company'], ['company-field']],
    [['companyId'], ['company-field']],
    [['company', 'companyId'], ['company-field']],
    [
      ['name', 'company'],
      ['name-field', 'company-field'],
    ],
    [['name', 'deletedField', 'notes'], ['name-field']],
  ])('watches %j as %j', (fields, watchedFieldMetadataIds) => {
    expect(derive({ eventName: 'person.updated', fields })).toEqual({
      settings: {
        objectMetadataId: 'person-object',
        action: 'updated',
        watchedFieldMetadataIds,
      },
    });
  });

  it.each([[['deletedField']], [['notes']]])(
    'skips a trigger that only watches %j',
    (fields) => {
      expect(derive({ eventName: 'person.updated', fields })).toEqual({
        skipReason: 'UNRESOLVED_SETTINGS',
      });
    },
  );

  it('keeps a trigger asking whether a plain text is an empty date', () => {
    expect(
      derive({
        eventName: 'person.updated',
        filter: {
          stepFilterGroups: [{ id: 'group', logicalOperator: 'AND' }],
          stepFilters: [
            {
              id: 'filter',
              type: 'DATE_TIME',
              operand: 'IS_NOT_EMPTY',
              stepOutputKey: 'lastContactAt',
              stepFilterGroupId: 'group',
              value: '',
            },
          ],
        },
      }),
    ).toHaveProperty('settings.conditionTree');
  });
});
