import { type TwentyPermissionFlag } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { GETTING_STARTED_STEP_PERMISSION_FLAGS } from 'src/engine/core-modules/getting-started/constants/getting-started-step-permission-flags.constant';
import { GETTING_STARTED_WORKFLOWS } from 'src/engine/core-modules/getting-started/constants/getting-started-workflows.constant';
import { GettingStartedStepActionKey } from 'src/engine/core-modules/getting-started/enums/getting-started-step-action-key.enum';
import { hasEmailStepWithoutSender } from 'src/engine/core-modules/getting-started/utils/has-email-step-without-sender.util';

export const filterGettingStartedStepActionKeys = ({
  stepActionKeys,
  permissionFlags,
  hasSendingMailbox,
  hasFeaturedApp,
  hasCalendarBookingPage,
}: {
  stepActionKeys: GettingStartedStepActionKey[];
  permissionFlags: Partial<Record<TwentyPermissionFlag, boolean>>;
  hasSendingMailbox: boolean;
  hasFeaturedApp: boolean;
  hasCalendarBookingPage: boolean;
}): GettingStartedStepActionKey[] =>
  stepActionKeys.filter((stepActionKey) => {
    const gettingStartedWorkflow = GETTING_STARTED_WORKFLOWS[stepActionKey];

    return (
      (hasFeaturedApp ||
        stepActionKey !== GettingStartedStepActionKey.INSTALL_APP) &&
      (hasCalendarBookingPage ||
        stepActionKey !== GettingStartedStepActionKey.BOOK_CALL) &&
      GETTING_STARTED_STEP_PERMISSION_FLAGS[stepActionKey].every(
        (permissionFlag) => permissionFlags[permissionFlag],
      ) &&
      (hasSendingMailbox ||
        !isDefined(gettingStartedWorkflow) ||
        !hasEmailStepWithoutSender(gettingStartedWorkflow.manifest))
    );
  });
