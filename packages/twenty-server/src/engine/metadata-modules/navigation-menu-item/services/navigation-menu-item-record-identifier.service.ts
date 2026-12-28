import { Inject, Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { FileUrlService } from 'src/engine/core-modules/file/file-url/file-url.service';
import { buildRecordAvatar } from 'src/engine/core-modules/record-crud/utils/build-record-avatar.util';
import { getRecordAvatarGlyph } from 'src/engine/core-modules/record-crud/utils/get-record-avatar-glyph.util';
import { getRecordDisplayName } from 'src/engine/core-modules/record-crud/utils/get-record-display-name.util';
import { getRecordImageIdentifier } from 'src/engine/core-modules/record-crud/utils/get-record-image-identifier.util';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { RECORD_IDENTIFIER_RESOLVERS } from 'src/engine/metadata-modules/navigation-menu-item/constants/record-identifier-resolvers.token';
import { RecordIdentifierDTO } from 'src/engine/metadata-modules/navigation-menu-item/dtos/record-identifier.dto';
import { type RecordIdentifierResolver } from 'src/engine/metadata-modules/navigation-menu-item/types/record-identifier-resolver.type';
import { getMinimalSelectForRecordIdentifier } from 'src/engine/metadata-modules/navigation-menu-item/utils/get-minimal-select-for-record-identifier.util';
import {
  PermissionsException,
  PermissionsExceptionCode,
} from 'src/engine/permissions/permissions.exception';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { formatResult } from 'src/engine/twenty-orm/utils/format-result.util';
import { FileFolder } from 'twenty-shared/types';

@Injectable()
export class NavigationMenuItemRecordIdentifierService {
  constructor(
    private readonly workspaceManyOrAllFlatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    @Inject(RECORD_IDENTIFIER_RESOLVERS)
    private readonly recordIdentifierResolvers: RecordIdentifierResolver[],
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly fileUrlService: FileUrlService,
    private readonly twentyConfigService: TwentyConfigService,
  ) {}

  async resolveRecordIdentifier({
    targetRecordId,
    targetObjectMetadataId,
    workspaceId,
    authContext,
    userWorkspaceId,
  }: {
    targetRecordId: string;
    targetObjectMetadataId: string;
    workspaceId: string;
    authContext?: WorkspaceAuthContext;
    userWorkspaceId?: string;
  }): Promise<RecordIdentifierDTO | null> {
    const { flatObjectMetadataMaps, flatFieldMetadataMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatObjectMetadataMaps', 'flatFieldMetadataMaps'],
        },
      );

    const objectMetadata = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: targetObjectMetadataId,
      flatEntityMaps: flatObjectMetadataMaps,
    });

    if (!isDefined(objectMetadata)) {
      return null;
    }

    const identifierResolver = this.recordIdentifierResolvers.find(
      ({ objectNameSingular }) =>
        objectNameSingular === objectMetadata.nameSingular,
    );
    const minimalSelectColumns =
      identifierResolver?.selectColumns ??
      getMinimalSelectForRecordIdentifier({
        flatObjectMetadata: objectMetadata,
        flatFieldMetadataMaps,
      });

    const resolvedAuthContext: WorkspaceAuthContext =
      authContext ??
      ({
        type: 'system',
        workspace: { id: workspaceId },
      } as WorkspaceAuthContext);

    // A caller who cannot read the record sees no identifier rather than an error
    const record = await this.workspaceOrmManager
      .executeInWorkspaceContext(async () => {
        const repository = this.workspaceOrmManager.getRepository(
          objectMetadata.nameSingular,
        );

        const alias = objectMetadata.nameSingular;
        const queryBuilder = repository.createQueryBuilder(alias);

        queryBuilder.select([]);

        for (const column of minimalSelectColumns) {
          queryBuilder.addSelect(`"${alias}"."${column}"`, column);
        }

        const rawResult = await queryBuilder
          .where(`"${alias}".id = :id`, { id: targetRecordId })
          .getRawOne();

        if (!isDefined(rawResult)) {
          return null;
        }

        return formatResult<{ id: string }>(
          rawResult,
          objectMetadata,
          flatObjectMetadataMaps,
          flatFieldMetadataMaps,
        );
      }, resolvedAuthContext)
      .catch((error: unknown) => {
        if (
          error instanceof PermissionsException &&
          error.code === PermissionsExceptionCode.PERMISSION_DENIED
        ) {
          return null;
        }

        throw error;
      });

    if (!isDefined(record)) {
      return null;
    }

    if (isDefined(identifierResolver)) {
      const recordIdentifier = await identifierResolver.resolve({
        workspaceId,
        userWorkspaceId:
          authContext?.type === 'user'
            ? authContext.userWorkspaceId
            : userWorkspaceId,
        record,
      });

      if (!isDefined(recordIdentifier)) {
        return null;
      }

      return {
        ...recordIdentifier,
        avatar: buildRecordAvatar({
          url: recordIdentifier.imageIdentifier,
          avatarGlyph: null,
        }),
      };
    }

    const labelIdentifier = getRecordDisplayName(
      record,
      objectMetadata,
      flatFieldMetadataMaps,
    );

    const imageIdentifier = await getRecordImageIdentifier({
      record,
      flatObjectMetadata: objectMetadata,
      flatFieldMetadataMaps,
      allowRequestsToTwentyIcons: this.twentyConfigService.get(
        'ALLOW_REQUESTS_TO_TWENTY_ICONS',
      ),
      signUrl: (fileId: string, fileFolder: FileFolder) =>
        this.fileUrlService.signFileByIdUrl({
          fileId,
          workspaceId,
          fileFolder,
        }),
    });

    return {
      id: record.id,
      labelIdentifier,
      imageIdentifier,
      avatar: buildRecordAvatar({
        url: imageIdentifier,
        avatarGlyph: getRecordAvatarGlyph({
          record,
          flatObjectMetadata: objectMetadata,
          flatFieldMetadataMaps,
        }),
      }),
    };
  }
}
