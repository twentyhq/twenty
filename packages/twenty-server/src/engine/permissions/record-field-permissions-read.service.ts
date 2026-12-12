/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { isBoolean } from '@sniptt/guards';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findManyFlatEntityByUniversalIdentifierInUniversalFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-universal-identifier-in-universal-flat-entity-maps.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { PermissionsMetadataMapsService } from 'src/engine/permissions/internal/combine/services/permissions-metadata-maps.service';
import { type PermissionsMetadataMaps } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { RESTRICTED_PLACEHOLDER_FIELD_UNIVERSAL_IDENTIFIERS } from 'src/engine/permissions/constants/restricted-placeholder-field-universal-identifiers.constant';
import { buildFieldsUnreadableByEveryMatchingRuleSQLConditions } from 'src/engine/permissions/internal/field-access/utils/build-fields-unreadable-by-every-matching-rule-sql-conditions.util';
import { findRlsRuleInaccessibleFields } from 'src/engine/permissions/internal/field-access/utils/find-rls-rule-inaccessible-fields.util';
import { findRelatedRecordPathUnreadableNestedFields } from 'src/engine/permissions/internal/related-record-path/utils/find-related-record-path-unreadable-nested-fields.util';
import { renderRlsRecordFilterToSql } from 'src/engine/permissions/internal/rls/utils/render-rls-record-filter-to-sql.util';
import { buildRlsRulesRecordFilter } from 'src/engine/permissions/internal/rls/utils/resolve-rls-rule-record-filter.util';
import {
  PermissionsException,
  PermissionsExceptionCode,
  PermissionsExceptionMessage,
} from 'src/engine/permissions/permissions.exception';
import { RecordPermissionReadRepository } from 'src/engine/permissions/internal/record-permission-repository/repositories/record-permission-read.repository';
import { RecordPermissionsReadService } from 'src/engine/permissions/record-permissions-read.service';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { type ObjectQuestion } from 'src/engine/permissions/types/record-permissions-question.type';
import { type SQLCondition } from 'src/engine/permissions/types/sql-condition.type';

type UnreadableFieldsSQLCondition = {
  fieldMetadataIds: string[];
  sqlCondition: SQLCondition;
};

@Injectable()
export class RecordFieldPermissionsReadService {
  constructor(
    private readonly permissionsMetadataMapsService: PermissionsMetadataMapsService,
    private readonly recordPermissionsReadService: RecordPermissionsReadService,
    private readonly recordPermissionReadRepository: RecordPermissionReadRepository,
  ) {}

  async findRecordUnreadableFieldMetadataIdsByRecordId({
    principals,
    objectMetadataId,
    recordIds,
  }: ObjectQuestion & { recordIds: string[] }): Promise<
    Map<string, Set<string>>
  > {
    const unreadableFieldMetadataIdsByRecordId = new Map(
      recordIds.map((recordId) => [recordId, new Set<string>()]),
    );

    if (!isDefined(principals) || !isNonEmptyArray(recordIds)) {
      return unreadableFieldMetadataIdsByRecordId;
    }

    const { flatObjectMetadata } = await this.findObjectMetadataOrThrow({
      principals,
      objectMetadataId,
    });
    const unreadableFieldsSQLConditions =
      await this.buildUnreadableFieldsSQLConditions({
        principals,
        objectMetadataId,
        tableAlias: flatObjectMetadata.nameSingular,
      });

    if (!isNonEmptyArray(unreadableFieldsSQLConditions)) {
      return unreadableFieldMetadataIdsByRecordId;
    }

    const matchingRecordIdsByCondition =
      await this.recordPermissionReadRepository.findRecordIdsMatchingSQLConditions(
        {
          workspaceId: principals.workspaceId,
          flatObjectMetadata,
          recordIds,
          sqlConditions: unreadableFieldsSQLConditions.map(
            ({ sqlCondition }) => sqlCondition,
          ),
        },
      );

    unreadableFieldsSQLConditions.forEach(({ fieldMetadataIds }, index) => {
      for (const recordId of matchingRecordIdsByCondition[index]) {
        const unreadableFieldMetadataIds =
          unreadableFieldMetadataIdsByRecordId.get(recordId);

        if (!isDefined(unreadableFieldMetadataIds)) {
          throw new PermissionsException(
            `Record ${recordId} matched a field restriction but was not requested`,
            PermissionsExceptionCode.RECORD_PERMISSION_QUERY_INVALID,
          );
        }

        for (const fieldMetadataId of fieldMetadataIds) {
          unreadableFieldMetadataIds.add(fieldMetadataId);
        }
      }
    });

    return unreadableFieldMetadataIdsByRecordId;
  }

  findUnreadableFields(question: ObjectQuestion): Promise<Set<string>> {
    return this.findObjectInaccessibleFieldMetadataIds({
      ...question,
      inaccessibleFieldsKey: 'unreadableFields',
    });
  }

  findUneditableFields(question: ObjectQuestion): Promise<Set<string>> {
    return this.findObjectInaccessibleFieldMetadataIds({
      ...question,
      inaccessibleFieldsKey: 'uneditableFields',
    });
  }

  async findFieldsUnreadableOnSomeRecords(
    question: ObjectQuestion,
  ): Promise<Set<string>> {
    const { principals, objectMetadataId } = question;
    const unreadableFieldMetadataIds =
      await this.findUnreadableFields(question);

    if (!isDefined(principals)) {
      return unreadableFieldMetadataIds;
    }

    const { metadataMaps, flatObjectMetadata } =
      await this.findObjectMetadataOrThrow({ principals, objectMetadataId });
    const rlsRuleInaccessibleFields = findRlsRuleInaccessibleFields({
      computedRecordPermissions:
        await this.permissionsMetadataMapsService.loadRecordsPermissionsForPrincipals(
          { principals },
        ),
      objectMetadataId,
      inaccessibleFieldsKey: 'unreadableFields',
    });
    const unreadableNestedFields = findRelatedRecordPathUnreadableNestedFields({
      principals,
      metadataMaps,
      flatObjectMetadata,
    });

    return new Set([
      ...unreadableFieldMetadataIds,
      ...rlsRuleInaccessibleFields.flatMap(
        ({ fieldMetadataIds }) => fieldMetadataIds,
      ),
      ...unreadableNestedFields.map(({ fieldMetadataId }) => fieldMetadataId),
    ]);
  }

  async buildUnreadableFieldsSQLConditions({
    principals,
    objectMetadataId,
    tableAlias,
  }: ObjectQuestion & { tableAlias: string }): Promise<
    (UnreadableFieldsSQLCondition & { placeholderFieldMetadataIds: string[] })[]
  > {
    if (!isDefined(principals)) {
      return [];
    }

    const unreadableFieldsSQLConditions = [
      ...(await this.buildRlsRuleUnreadableFieldsSQLConditions({
        principals,
        objectMetadataId,
        tableAlias,
      })),
      ...(await this.buildUnreadableNestedFieldsSQLConditions({
        principals,
        objectMetadataId,
        tableAlias,
      })),
    ];

    if (!isNonEmptyArray(unreadableFieldsSQLConditions)) {
      return [];
    }

    const { metadataMaps, flatObjectMetadata } =
      await this.findObjectMetadataOrThrow({ principals, objectMetadataId });

    const placeholderFieldMetadataIds =
      findManyFlatEntityByUniversalIdentifierInUniversalFlatEntityMaps({
        flatEntityMaps: metadataMaps.flatFieldMetadataMaps,
        universalIdentifiers:
          RESTRICTED_PLACEHOLDER_FIELD_UNIVERSAL_IDENTIFIERS,
      })
        .filter(
          (flatFieldMetadata) =>
            flatFieldMetadata.objectMetadataId === flatObjectMetadata.id,
        )
        .map(({ id }) => id);

    return unreadableFieldsSQLConditions.map(
      (unreadableFieldsSQLCondition) => ({
        ...unreadableFieldsSQLCondition,
        placeholderFieldMetadataIds,
      }),
    );
  }

  private async buildRlsRuleUnreadableFieldsSQLConditions({
    principals,
    objectMetadataId,
    tableAlias,
  }: {
    principals: PermissionsPrincipalsWithRolesContext;
    objectMetadataId: string;
    tableAlias: string;
  }): Promise<UnreadableFieldsSQLCondition[]> {
    const rlsRuleInaccessibleFields = findRlsRuleInaccessibleFields({
      computedRecordPermissions:
        await this.permissionsMetadataMapsService.loadRecordsPermissionsForPrincipals(
          { principals },
        ),
      objectMetadataId,
      inaccessibleFieldsKey: 'unreadableFields',
    });

    if (!isNonEmptyArray(rlsRuleInaccessibleFields)) {
      return [];
    }

    const { metadataMaps, flatObjectMetadata } =
      await this.findObjectMetadataOrThrow({ principals, objectMetadataId });

    return buildFieldsUnreadableByEveryMatchingRuleSQLConditions(
      rlsRuleInaccessibleFields.map(
        ({ rowLevelPermissionRule, fieldMetadataIds }) => ({
          fieldMetadataIds,
          sqlCondition: renderRlsRecordFilterToSql({
            recordFilter: buildRlsRulesRecordFilter({
              principals,
              metadataMaps,
              rowLevelPermissionRules: [rowLevelPermissionRule],
            }),
            tableAlias,
            objectMetadata: flatObjectMetadata,
            flatFieldMetadataMaps: metadataMaps.flatFieldMetadataMaps,
            flatObjectMetadataMaps: metadataMaps.flatObjectMetadataMaps,
          }) ?? { sql: 'TRUE', parameters: {} },
        }),
      ),
    );
  }

  private async buildUnreadableNestedFieldsSQLConditions({
    principals,
    objectMetadataId,
    tableAlias,
  }: {
    principals: PermissionsPrincipalsWithRolesContext;
    objectMetadataId: string;
    tableAlias: string;
  }): Promise<UnreadableFieldsSQLCondition[]> {
    const { metadataMaps, flatObjectMetadata } =
      await this.findObjectMetadataOrThrow({ principals, objectMetadataId });
    const unreadableNestedFields = findRelatedRecordPathUnreadableNestedFields({
      principals,
      metadataMaps,
      flatObjectMetadata,
    });

    if (!isNonEmptyArray(unreadableNestedFields)) {
      return [];
    }

    const fieldReadableSQLConditions =
      await this.recordPermissionsReadService.buildReadRecordsAccessSQLConditionsShowingSourceFields(
        {
          principals,
          objectMetadataId,
          tableAlias,
          sourceFields: unreadableNestedFields,
        },
      );

    return unreadableNestedFields.flatMap(
      ({ fieldMetadataId }, unreadableNestedFieldIndex) => {
        const fieldReadableSQLCondition =
          fieldReadableSQLConditions[unreadableNestedFieldIndex];

        if (isBoolean(fieldReadableSQLCondition)) {
          if (fieldReadableSQLCondition) {
            return [];
          }

          return [
            {
              fieldMetadataIds: [fieldMetadataId],
              sqlCondition: { sql: 'TRUE', parameters: {} },
            },
          ];
        }

        return [
          {
            fieldMetadataIds: [fieldMetadataId],
            sqlCondition: {
              sql: `NOT (${fieldReadableSQLCondition.sql})`,
              parameters: fieldReadableSQLCondition.parameters,
            },
          },
        ];
      },
    );
  }

  private async findObjectInaccessibleFieldMetadataIds({
    principals,
    objectMetadataId,
    inaccessibleFieldsKey,
  }: ObjectQuestion & {
    inaccessibleFieldsKey: 'unreadableFields' | 'uneditableFields';
  }): Promise<Set<string>> {
    if (!isDefined(principals)) {
      return new Set();
    }

    const { flatObjectMetadata } = await this.findObjectMetadataOrThrow({
      principals,
      objectMetadataId,
    });
    const objectRecordsPermissions = (
      await this.permissionsMetadataMapsService.loadRecordsPermissionsForPrincipals(
        { principals },
      )
    ).objects[objectMetadataId];

    if (!isDefined(objectRecordsPermissions)) {
      return new Set(flatObjectMetadata.fieldIds);
    }

    return new Set(objectRecordsPermissions[inaccessibleFieldsKey]);
  }

  private async findObjectMetadataOrThrow({
    principals,
    objectMetadataId,
  }: {
    principals: PermissionsPrincipalsWithRolesContext;
    objectMetadataId: string;
  }): Promise<{
    metadataMaps: PermissionsMetadataMaps;
    flatObjectMetadata: FlatObjectMetadata;
  }> {
    const metadataMaps =
      await this.permissionsMetadataMapsService.loadForPrincipals({
        principals,
      });
    const flatObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: objectMetadataId,
      flatEntityMaps: metadataMaps.flatObjectMetadataMaps,
    });

    if (!isDefined(flatObjectMetadata)) {
      throw new PermissionsException(
        PermissionsExceptionMessage.OBJECT_METADATA_NOT_FOUND,
        PermissionsExceptionCode.OBJECT_METADATA_NOT_FOUND,
      );
    }

    return { metadataMaps, flatObjectMetadata };
  }
}
