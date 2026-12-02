import { isMarketplaceApplication } from 'src/engine/core-modules/application/application-manifest/utils/is-marketplace-application.util';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';

// LOCAL apps are under development in this workspace, so their grant keeps copying the request
export const isApplicationGrantRoleApprovalRequired = ({
  flatApplication,
  workspaceCustomApplicationUniversalIdentifier,
}: {
  flatApplication: Pick<FlatApplication, 'universalIdentifier' | 'sourceType'>;
  workspaceCustomApplicationUniversalIdentifier: string;
}): boolean =>
  flatApplication.sourceType !== ApplicationRegistrationSourceType.LOCAL &&
  isMarketplaceApplication({
    universalIdentifier: flatApplication.universalIdentifier,
    sourceType: flatApplication.sourceType,
    workspaceCustomApplicationUniversalIdentifier,
  });
