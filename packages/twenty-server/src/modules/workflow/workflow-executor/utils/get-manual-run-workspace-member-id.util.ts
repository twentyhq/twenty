import { type ActorMetadata, FieldActorSource } from 'twenty-shared/types';

export const getManualRunWorkspaceMemberId = (
  runCreatedBy: Pick<ActorMetadata, 'source' | 'workspaceMemberId'>,
): string | null => {
  const isManualRun = runCreatedBy.source === FieldActorSource.MANUAL;

  if (!isManualRun) {
    return null;
  }

  return runCreatedBy.workspaceMemberId ?? null;
};
