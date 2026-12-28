import { type TriggerTargetType } from 'src/engine/core-modules/trigger/types/trigger-target.type';

export type DispatchWorkspaceCronTriggersJobData = {
  workspaceId: string;
  // The tick's time, so a job that waits in the queue still fires the triggers due at that minute
  firedAt: string;
  targetTypes?: TriggerTargetType[];
};
