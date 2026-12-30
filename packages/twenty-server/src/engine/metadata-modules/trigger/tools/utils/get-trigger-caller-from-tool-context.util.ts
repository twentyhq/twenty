import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type TriggerCaller } from 'src/engine/metadata-modules/trigger/types/trigger-caller.type';

export const getTriggerCallerFromToolContext = ({
  workspaceId,
  authContext,
  application,
}: Pick<
  ToolContext,
  'workspaceId' | 'authContext' | 'application'
>): TriggerCaller => ({
  workspaceId,
  authContext,
  callingApplication: application,
});
