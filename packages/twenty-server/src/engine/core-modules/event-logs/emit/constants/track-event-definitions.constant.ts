import { type InputJsonSchema } from 'twenty-shared/logic-function';

import { STANDARD_EVENT_METADATA_DEFINITIONS } from 'src/engine/metadata-modules/event-metadata/constants/standard-event-metadata-definitions.constant';

const defineLogOnlyEvents = <
  const TDefinitions extends Record<
    string,
    { logName: string; schema: InputJsonSchema }
  >,
>(
  definitions: TDefinitions,
): TDefinitions => definitions;

export const TRACK_EVENT_DEFINITIONS = {
  ...STANDARD_EVENT_METADATA_DEFINITIONS,
  ...defineLogOnlyEvents({
    workspaceCreated: {
      logName: 'Workspace Created',
      schema: { type: 'object', properties: {} },
    },
    logicFunctionExecuted: {
      logName: 'Logic Function Executed',
      schema: {
        type: 'object',
        properties: {
          duration: { type: 'number' },
          status: { type: 'string', enum: ['IDLE', 'SUCCESS', 'ERROR'] },
          errorType: { type: 'string' },
          functionId: { type: 'string' },
          functionName: { type: 'string' },
        },
        required: ['duration', 'status', 'functionId', 'functionName'],
      },
    },
  }),
};
