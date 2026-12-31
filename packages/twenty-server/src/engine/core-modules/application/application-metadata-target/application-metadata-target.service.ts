import { Injectable } from '@nestjs/common';

import { doNotTranslate } from 'twenty-shared/i18n';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { ApplicationRegistrationLookupService } from 'src/engine/core-modules/application/application-registration/application-registration-lookup/application-registration-lookup.service';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { getCallingApplicationFromAuthContext } from 'src/engine/core-modules/application/utils/get-calling-application-from-auth-context.util';
import { isApplicationInCallingApplicationScope } from 'src/engine/core-modules/application/utils/is-application-in-calling-application-scope.util';
import { isWorkspaceCustomApplication } from 'src/engine/core-modules/application/utils/is-workspace-custom-application.util';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';

@Injectable()
export class ApplicationMetadataTargetService {
  constructor(
    private readonly applicationService: ApplicationService,
    private readonly applicationRegistrationLookupService: ApplicationRegistrationLookupService,
    private readonly featureFlagService: FeatureFlagService,
  ) {}

  async findTargetFlatApplicationOrThrow({
    applicationId,
    authContext,
  }: {
    applicationId: string;
    authContext: WorkspaceAuthContext;
  }): Promise<FlatApplication> {
    const { id: workspaceId, workspaceCustomApplicationId } =
      authContext.workspace;

    const isTargetEnabled = await this.featureFlagService.isFeatureEnabled(
      FeatureFlagKey.IS_TEAMS_APPLICATION_METADATA_API_ENABLED,
      workspaceId,
    );

    if (!isTargetEnabled) {
      throw new ApplicationException(
        doNotTranslate(
          `Choosing the application of a metadata change requires the ${FeatureFlagKey.IS_TEAMS_APPLICATION_METADATA_API_ENABLED} feature flag`,
        ),
        ApplicationExceptionCode.INVALID_INPUT,
      );
    }

    if (
      !isApplicationInCallingApplicationScope({
        applicationId,
        callingApplication: getCallingApplicationFromAuthContext(authContext),
        operation: 'manage',
        workspaceCustomApplicationId,
      })
    ) {
      throw new ApplicationException(
        doNotTranslate('An application can only change its own metadata'),
        ApplicationExceptionCode.FORBIDDEN,
      );
    }

    const flatApplication =
      await this.applicationService.findInstalledFlatApplicationOrThrow({
        applicationId,
        workspaceId,
      });

    if (
      isWorkspaceCustomApplication({
        application: flatApplication,
        workspaceCustomApplicationId,
      })
    ) {
      return flatApplication;
    }

    if (
      flatApplication.sourceType !== ApplicationRegistrationSourceType.LOCAL ||
      !isDefined(flatApplication.applicationRegistrationId)
    ) {
      throw new ApplicationException(
        doNotTranslate(
          'Only an application developed in this workspace can be changed',
        ),
        ApplicationExceptionCode.FORBIDDEN,
      );
    }

    await this.applicationRegistrationLookupService.findOneByIdOwnedByWorkspaceOrThrow(
      {
        applicationRegistrationId: flatApplication.applicationRegistrationId,
        workspaceId,
      },
    );

    return flatApplication;
  }
}
