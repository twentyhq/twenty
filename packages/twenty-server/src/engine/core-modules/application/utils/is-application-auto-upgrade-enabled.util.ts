import { type ApplicationRegistrationEntity } from 'src/engine/core-modules/application/application-registration/application-registration.entity';
import { type ApplicationEntity } from 'src/engine/core-modules/application/application.entity';

// The owner workspace runs the shared server-route resolver every other
// install depends on, so its install always follows the latest version
export const isApplicationAutoUpgradeEnabled = ({
  application,
  applicationRegistration,
}: {
  application: Pick<ApplicationEntity, 'autoUpgrade' | 'workspaceId'>;
  applicationRegistration: Pick<
    ApplicationRegistrationEntity,
    'ownerWorkspaceId'
  >;
}): boolean =>
  application.autoUpgrade ||
  applicationRegistration.ownerWorkspaceId === application.workspaceId;
