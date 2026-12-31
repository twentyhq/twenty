import { isDefined } from 'twenty-shared/utils';

import { requireApproval } from '@/app/deployment/require-approval';
import { normalizePullTarget } from '@/app/pull/normalize-pull-target';
import { readTargetBoundPullBase } from '@/app/pull/read-target-bound-pull-base';
import { formatWorkspace } from '@/app/workspace-application/format-workspace';
import { type WorkspaceApplication } from '@/app/workspace-application/workspace-application.type';
import { readBooleanOption } from '@/catalog/read-command-values';
import { type TargetCommandContext } from '@/catalog/types/target-command-context.type';
import { isInteractionAllowed } from '@/program/is-interaction-allowed';

export const confirmWorkspaceApplicationTarget = async ({
  appPath,
  workspaceApplication: { universalIdentifier, workspace },
  context: { target, options, output, outputMode, signal },
}: {
  appPath: string;
  workspaceApplication: WorkspaceApplication;
  context: TargetCommandContext;
}) => {
  const destination = `workspace ${formatWorkspace(workspace)} on ${target.apiUrl}`;

  output.progress({ message: `Targeting ${destination}.` });

  const currentTarget = normalizePullTarget({
    apiUrl: target.apiUrl,
    workspaceId: workspace.id,
  });
  const { recordedTarget } = await readTargetBoundPullBase({
    appPath,
    target: currentTarget,
    applicationUniversalIdentifier: universalIdentifier,
  });

  if (
    !isDefined(recordedTarget) ||
    (recordedTarget.apiUrl === currentTarget.apiUrl &&
      recordedTarget.workspaceId === currentTarget.workspaceId)
  ) {
    return;
  }

  const origin = `workspace ${recordedTarget.workspaceId} on ${recordedTarget.apiUrl}`;

  await requireApproval({
    isApproved: readBooleanOption(options, 'yes'),
    canPrompt: isInteractionAllowed({ options, outputMode }),
    question: `This project was last pulled from or applied to ${origin}. Apply it to ${destination}?`,
    code: 'CONFIRMATION_REQUIRED',
    message: `This project was last pulled from or applied to ${origin}, not ${destination}. Nothing was applied.`,
    hint: 'Check the target, then pass --yes to apply it there. --yes also approves object and field deletions, so review them first with twenty app plan.',
    declinedMessage: 'Stopped at the confirmation prompt. Nothing was applied.',
    signal,
  });
};
