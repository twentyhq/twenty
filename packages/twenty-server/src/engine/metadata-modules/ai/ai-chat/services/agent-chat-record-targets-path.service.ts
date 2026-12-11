import { Injectable, Logger } from '@nestjs/common';

import {
  getRelatedRecordPathUniversalIdentifier,
  TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
} from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';
import { resolveEffectiveRelatedRecordPath } from 'src/engine/metadata-modules/flat-related-record-path/utils/resolve-effective-related-record-path.util';
import {
  RelatedRecordPathException,
  RelatedRecordPathExceptionCode,
} from 'src/engine/metadata-modules/related-record-path/related-record-path.exception';
import { getRelatedRecordPathFieldMetadataUniversalIdentifiers } from 'src/engine/metadata-modules/related-record-path/utils/get-related-record-path-field-metadata-universal-identifiers.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { computeTwentyStandardApplicationAllFlatEntityMaps } from 'src/engine/workspace-manager/twenty-standard-application/utils/twenty-standard-application-all-flat-entity-maps.constant';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

const RECORD_TARGETS_FIELD_UNIVERSAL_IDENTIFIER =
  STANDARD_OBJECTS.agentChatThread.fields.recordTargets.universalIdentifier;

const CHAT_RECORD_TARGETS_RELATED_RECORD_PATH_UNIVERSAL_IDENTIFIER =
  getRelatedRecordPathUniversalIdentifier({
    applicationUniversalIdentifier:
      TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
    fieldMetadataUniversalIdentifiers: [
      RECORD_TARGETS_FIELD_UNIVERSAL_IDENTIFIER,
    ],
  });

// TODO(@charlesBochet): remove with the agent-chat:switch-to-rules command once every workspace reaches chats through access rules
@Injectable()
export class AgentChatRecordTargetsPathService {
  private readonly logger = new Logger(AgentChatRecordTargetsPathService.name);

  constructor(
    private readonly applicationService: ApplicationService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
  ) {}

  async addMissingPathOrThrow({
    workspaceId,
    isDryRun,
  }: {
    workspaceId: string;
    isDryRun: boolean;
  }): Promise<void> {
    const { flatFieldMetadataMaps, flatRelatedRecordPathMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatFieldMetadataMaps',
        'flatRelatedRecordPathMaps',
      ]);

    const existingPath = Object.values(
      flatRelatedRecordPathMaps.byUniversalIdentifier,
    )
      .filter(isDefined)
      .find(
        (flatRelatedRecordPath) =>
          getRelatedRecordPathFieldMetadataUniversalIdentifiers(
            flatRelatedRecordPath,
          ).join(':') === RECORD_TARGETS_FIELD_UNIVERSAL_IDENTIFIER,
      );

    if (
      isDefined(existingPath) &&
      !resolveEffectiveRelatedRecordPath(existingPath).isActive
    ) {
      throw new RelatedRecordPathException(
        `The chat record targets related record path is inactive in workspace ${workspaceId}, activate it before switching`,
        RelatedRecordPathExceptionCode.INVALID_RELATED_RECORD_PATH_INPUT,
      );
    }

    const isRecordTargetsFieldActive =
      flatFieldMetadataMaps.byUniversalIdentifier[
        RECORD_TARGETS_FIELD_UNIVERSAL_IDENTIFIER
      ]?.isActive ?? false;

    if (isDefined(existingPath) || !isRecordTargetsFieldActive) {
      return;
    }

    this.logger.log(
      `${isDryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: creating the chat record targets related record path`,
    );

    if (isDryRun) {
      return;
    }

    const standardFlatRelatedRecordPath =
      findFlatEntityByUniversalIdentifierOrThrow({
        universalIdentifier:
          CHAT_RECORD_TARGETS_RELATED_RECORD_PATH_UNIVERSAL_IDENTIFIER,
        flatEntityMaps: computeTwentyStandardApplicationAllFlatEntityMaps({
          now: new Date().toISOString(),
          workspaceId: v4(),
          twentyStandardApplicationId: v4(),
        }).allFlatEntityMaps.flatRelatedRecordPathMaps,
      });
    const { twentyStandardFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );
    const flatRelatedRecordPathToCreate = {
      ...standardFlatRelatedRecordPath,
      id: v4(),
      workspaceId,
      applicationId: twentyStandardFlatApplication.id,
    };

    const result =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunLegacyWorkspaceMigration(
        {
          workspaceId,
          isSystemBuild: true,
          applicationUniversalIdentifier:
            TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
          allFlatEntityOperationByMetadataName: {
            relatedRecordPath: {
              flatEntityToCreate: [flatRelatedRecordPathToCreate],
              flatEntityToDelete: [],
              flatEntityToUpdate: [],
            },
          },
        },
      );

    if (result.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        result,
        `Failed to add the chat record targets related record path for workspace ${workspaceId}`,
      );
    }
  }
}
