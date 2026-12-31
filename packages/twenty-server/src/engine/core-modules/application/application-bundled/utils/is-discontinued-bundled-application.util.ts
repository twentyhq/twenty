import { isDefined } from 'twenty-shared/utils';

import { findBundledApplication } from 'src/engine/core-modules/application/application-bundled/utils/find-bundled-application.util';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';

// Not stored as unlisted: during a rollout an older server would unlist apps only the newer one ships
export const isDiscontinuedBundledApplication = ({
  sourceType,
  universalIdentifier,
}: {
  sourceType: ApplicationRegistrationSourceType;
  universalIdentifier: string;
}): boolean =>
  sourceType === ApplicationRegistrationSourceType.BUNDLED &&
  !isDefined(findBundledApplication(universalIdentifier));
