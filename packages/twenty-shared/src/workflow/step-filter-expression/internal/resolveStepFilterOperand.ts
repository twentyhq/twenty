import { DATABASE_EVENT_ACTIONS_READING_BEFORE_SNAPSHOT } from '@/constants/DatabaseEventActionsReadingBeforeSnapshot';
import { DATABASE_EVENT_ACTIONS_WITH_PREVIOUS_RECORD } from '@/constants/DatabaseEventActionsWithPreviousRecord';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { type StepFilterConversionEvent } from '@/workflow/types/StepFilterConversionEvent';
import { type StepFilterConversionMode } from '@/workflow/types/StepFilterConversionMode';
import { parseStepFilterVariablePath } from '@/workflow/step-filter-expression/internal/parseStepFilterVariablePath';
import { resolveRecordFieldOperand } from '@/workflow/step-filter-expression/internal/resolveRecordFieldOperand';
import { type StepFilterOperand } from '@/workflow/step-filter-expression/internal/StepFilterOperand';
import { type StepFilterRecordSnapshotName } from '@/workflow/step-filter-expression/internal/StepFilterRecordSnapshotName';
import { type StepFilterRecordSnapshotRead } from '@/workflow/step-filter-expression/internal/StepFilterRecordSnapshotRead';
import { throwStepFilterConversionError } from '@/workflow/step-filter-expression/internal/throwStepFilterConversionError';
import { toEventVariableOperand } from '@/workflow/step-filter-expression/internal/toEventVariableOperand';
import { TRIGGER_STEP_ID } from '@/workflow/constants/TriggerStepId';

const getRecordSnapshotRead = ({
  event,
  snapshotName,
}: {
  event: Pick<
    Extract<StepFilterConversionEvent, { kind: 'RECORD_EVENT' }>,
    'action'
  >;
  snapshotName: StepFilterRecordSnapshotName;
}): StepFilterRecordSnapshotRead => {
  const isRecordBefore =
    DATABASE_EVENT_ACTIONS_READING_BEFORE_SNAPSHOT.includes(event.action);

  if (snapshotName === (isRecordBefore ? 'before' : 'after')) {
    return 'CURRENT';
  }

  if (
    snapshotName === 'before' &&
    DATABASE_EVENT_ACTIONS_WITH_PREVIOUS_RECORD.includes(event.action)
  ) {
    return 'PREVIOUS';
  }

  return 'RAW';
};

export const resolveStepFilterOperand = ({
  variablePath,
  fields,
  event,
  mode,
}: {
  variablePath: string;
  fields: ExpressionFieldDescriptor[];
  event: StepFilterConversionEvent;
  mode: StepFilterConversionMode;
}): StepFilterOperand => {
  const [stepId, ...segments] = parseStepFilterVariablePath(variablePath) ?? [];

  if (stepId !== TRIGGER_STEP_ID || segments.length === 0) {
    return throwStepFilterConversionError({
      reason: 'UNSUPPORTED_VARIABLE',
      message: `"${variablePath}" is not a value of the trigger`,
    });
  }

  const [propertiesSegment, snapshotName, ...fieldPath] = segments;

  if (
    event.kind !== 'RECORD_EVENT' ||
    propertiesSegment !== 'properties' ||
    (snapshotName !== 'before' && snapshotName !== 'after') ||
    fieldPath.length === 0
  ) {
    return toEventVariableOperand(segments);
  }

  return resolveRecordFieldOperand({
    snapshotName,
    snapshotRead: getRecordSnapshotRead({ event, snapshotName }),
    fieldPath,
    fields,
    mode,
  });
};
