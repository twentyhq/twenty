import { isWorkflowValidationIssueBlockingSave } from 'twenty-shared/workflow';

import { getTriggerObjectIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-trigger-object-issues.util';
import {
  type WorkflowDatabaseEventTrigger,
  type WorkflowManualTrigger,
  WorkflowTriggerType,
} from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

const getIssues = (
  trigger: WorkflowDatabaseEventTrigger | WorkflowManualTrigger,
) =>
  getTriggerObjectIssues({
    trigger,
    objectIdByNameSingular: { company: 'company-id', person: 'person-id' },
  });

const buildDatabaseEventTrigger = (
  eventName: string,
): WorkflowDatabaseEventTrigger => ({
  name: 'Event',
  type: WorkflowTriggerType.DATABASE_EVENT,
  settings: { eventName, outputSchema: {} },
});

const buildManualTrigger = (
  availability: WorkflowManualTrigger['settings']['availability'],
): WorkflowManualTrigger => ({
  name: 'Launch',
  type: WorkflowTriggerType.MANUAL,
  settings: { availability, outputSchema: {} },
});

describe('getTriggerObjectIssues', () => {
  it('accepts triggers on an object of the workspace', () => {
    expect(getIssues(buildDatabaseEventTrigger('company.created'))).toEqual([]);
    expect(
      getIssues(
        buildManualTrigger({
          type: 'SINGLE_RECORD',
          objectNameSingular: 'person',
        }),
      ),
    ).toEqual([]);
  });

  it('accepts a manual trigger that targets no object', () => {
    expect(getIssues(buildManualTrigger({ type: 'GLOBAL' }))).toEqual([]);
    expect(getIssues(buildManualTrigger(undefined))).toEqual([]);
  });

  it('flags an event on an unknown object and suggests a full event name', () => {
    expect(getIssues(buildDatabaseEventTrigger('compny.created'))).toEqual([
      expect.objectContaining({
        code: 'INVALID_SETTING_VALUE',
        stepId: 'trigger',
        path: 'settings.eventName',
        suggestions: ['company.created'],
      }),
    ]);
  });

  it('keeps a draft whose trigger object was deleted editable', () => {
    const [issue] = getIssues(buildDatabaseEventTrigger('deleted.created'));

    expect(isWorkflowValidationIssueBlockingSave(issue)).toBe(false);
  });

  it('flags a manual trigger on records of an unknown object', () => {
    expect(
      getIssues(
        buildManualTrigger({
          type: 'BULK_RECORDS',
          objectNameSingular: 'compny',
        }),
      ),
    ).toEqual([
      expect.objectContaining({
        code: 'INVALID_SETTING_VALUE',
        stepId: 'trigger',
        path: 'settings.availability.objectNameSingular',
        suggestions: ['company'],
      }),
    ]);
  });
});
