import {
  FieldMetadataType,
  type StepFilter,
  StepLogicalOperator,
  ViewFilterOperand,
} from 'twenty-shared/types';
import { isWorkflowValidationIssueBlockingActivation } from 'twenty-shared/workflow';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type WorkflowValidationContext } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-validation-context.type';
import { getTriggerRowIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-trigger-row-issues.util';
import {
  type WorkflowTrigger,
  WorkflowTriggerType,
} from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

const APPLICATION = '11111111-1111-4111-8111-111111111111';
const NOTE_OBJECT = '22222222-2222-4222-8222-222222222222';
const TITLE_FIELD = '33333333-3333-4333-8333-333333333333';

const context: Pick<
  WorkflowValidationContext,
  'flatObjectMetadataMaps' | 'flatFieldMetadataMaps' | 'application'
> = {
  flatObjectMetadataMaps: addFlatEntityToFlatEntityMapsOrThrow({
    flatEntity: getFlatObjectMetadataMock({
      id: NOTE_OBJECT,
      universalIdentifier: NOTE_OBJECT,
      nameSingular: 'note',
      fieldIds: [TITLE_FIELD],
      fieldUniversalIdentifiers: [TITLE_FIELD],
    }),
    flatEntityMaps: createEmptyFlatEntityMaps(),
  }),
  flatFieldMetadataMaps: addFlatEntityToFlatEntityMapsOrThrow({
    flatEntity: getFlatFieldMetadataMock({
      id: TITLE_FIELD,
      universalIdentifier: TITLE_FIELD,
      objectMetadataId: NOTE_OBJECT,
      objectMetadataUniversalIdentifier: NOTE_OBJECT,
      name: 'title',
      type: FieldMetadataType.TEXT,
    }),
    flatEntityMaps: createEmptyFlatEntityMaps(),
  }),
  application: {
    applicationId: APPLICATION,
    applicationUniversalIdentifier: APPLICATION,
    flatEventMetadataMaps: createEmptyFlatEntityMaps(),
  },
};

const buildStepFilter = (
  stepFilter: Pick<StepFilter, 'type' | 'stepOutputKey' | 'value'>,
): StepFilter => ({
  id: 'filter',
  stepFilterGroupId: 'group',
  operand: ViewFilterOperand.IS,
  ...stepFilter,
});

// The filter of a record event is stored on its trigger without being part of its type
const buildTrigger = (stepFilters: StepFilter[]): WorkflowTrigger =>
  JSON.parse(
    JSON.stringify({
      name: 'Note created',
      type: WorkflowTriggerType.DATABASE_EVENT,
      settings: {
        eventName: 'note.created',
        outputSchema: {},
        filter: {
          stepFilterGroups: [
            { id: 'group', logicalOperator: StepLogicalOperator.AND },
          ],
          stepFilters,
        },
      },
    }),
  );

const getIssues = (trigger: WorkflowTrigger) =>
  getTriggerRowIssues({ trigger, ...context });

describe('getTriggerRowIssues', () => {
  it('accepts a trigger whose filter becomes a condition', () => {
    expect(
      getIssues(
        buildTrigger([
          buildStepFilter({
            type: 'TEXT',
            stepOutputKey: '{{trigger.properties.after.title}}',
            value: 'Hello',
          }),
        ]),
      ),
    ).toEqual([]);
  });

  it.each([
    {
      case: 'a condition without a field',
      stepFilter: { type: 'unknown', stepOutputKey: '', value: '' },
      code: 'MISSING_SETTING',
      userFriendlyMessage:
        'A condition of the trigger filter has no field. Select a field or remove the condition.',
    },
    {
      case: 'a condition on a plain text',
      stepFilter: { type: 'TEXT', stepOutputKey: 'Hello', value: 'Hello' },
      code: 'STEP_FILTER_NOT_A_VARIABLE',
      userFriendlyMessage:
        'A condition of the trigger filter compares the text "{stepOutputKey}" instead of a field. Select a field or remove the condition.',
    },
    {
      case: 'a condition on a field the object does not have',
      stepFilter: {
        type: 'TEXT',
        stepOutputKey: '{{trigger.properties.after.subtitle}}',
        value: 'Hello',
      },
      code: 'FIELD_NOT_FOUND',
      userFriendlyMessage:
        'The trigger filter uses the field "{fieldPath}", which does not exist or is deactivated. Select another field or remove the condition.',
    },
  ])('refuses $case', ({ stepFilter, code, userFriendlyMessage }) => {
    const issues = getIssues(buildTrigger([buildStepFilter(stepFilter)]));

    expect(issues).toMatchObject([
      {
        severity: 'error',
        stepId: 'trigger',
        code,
        path: 'settings.filter',
        userFriendlyMessage: { message: userFriendlyMessage },
      },
    ]);
    expect(issues.every(isWorkflowValidationIssueBlockingActivation)).toBe(
      true,
    );
  });

  it('names the field at fault', () => {
    const [issue] = getIssues(
      buildTrigger([
        buildStepFilter({
          type: 'TEXT',
          stepOutputKey: '{{trigger.properties.after.subtitle}}',
          value: 'Hello',
        }),
      ]),
    );

    expect(issue?.userFriendlyMessage?.values).toEqual({
      fieldPath: 'subtitle',
    });
  });

  it('refuses a schedule that cannot be read', () => {
    expect(
      getIssues({
        name: 'Schedule',
        type: WorkflowTriggerType.CRON,
        settings: { type: 'CUSTOM', pattern: 'every monday', outputSchema: {} },
      }),
    ).toMatchObject([{ code: 'INVALID_SETTING_VALUE', path: 'settings' }]);
  });

  it('checks nothing for a trigger that gets no row, or without an application', () => {
    expect(
      getIssues({
        name: 'Manual',
        type: WorkflowTriggerType.MANUAL,
        settings: { outputSchema: {} },
      }),
    ).toEqual([]);
    expect(
      getTriggerRowIssues({
        trigger: buildTrigger([
          buildStepFilter({ type: 'unknown', stepOutputKey: '', value: '' }),
        ]),
        ...context,
        application: null,
      }),
    ).toEqual([]);
  });
});
