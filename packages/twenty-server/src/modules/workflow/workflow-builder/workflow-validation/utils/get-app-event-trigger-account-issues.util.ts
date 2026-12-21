import { msg } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';
import {
  TRIGGER_STEP_ID,
  type WorkflowValidationIssue,
} from 'twenty-shared/workflow';

import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { type WorkflowValidationApplicationContext } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-validation-context.type';
import { type WorkflowAppEventTrigger } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';
import { isAppEventTriggerMissingConnectedAccount } from 'src/modules/workflow/workflow-trigger/utils/is-app-event-trigger-missing-connected-account.util';

export const getAppEventTriggerAccountIssues = ({
  trigger,
  application,
}: {
  trigger: WorkflowAppEventTrigger;
  application: WorkflowValidationApplicationContext | null;
}): WorkflowValidationIssue[] => {
  if (!isDefined(application)) {
    return [];
  }

  const { connectedAccountId, eventUniversalIdentifier } = trigger.settings;

  const isMissingConnectedAccount = isAppEventTriggerMissingConnectedAccount({
    connectedAccountId,
    workflowApplicationId: application.applicationId,
    event: findFlatEntityByUniversalIdentifier({
      flatEntityMaps: application.flatEventMetadataMaps,
      universalIdentifier: eventUniversalIdentifier,
    }),
  });

  return isMissingConnectedAccount
    ? [
        {
          severity: 'error',
          code: 'MISSING_SETTING',
          message: 'The app event trigger has no connected account.',
          userFriendlyMessage: msg`Choose the account whose events start the workflow`,
          stepId: TRIGGER_STEP_ID,
          path: 'settings.connectedAccountId',
          hint: 'Set settings.connectedAccountId to the account whose events start the workflow.',
        },
      ]
    : [];
};
