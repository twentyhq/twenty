import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { isNull, isObject, isUndefined } from '@sniptt/guards';
import {
  FieldMetadataSettingsMapping,
  FieldMetadataType,
  ObjectRecord,
  RelationType,
} from 'twenty-shared/types';
import {
  assertIsDefinedOrThrow,
  assertUnreachable,
  isDefined,
  isFormulaFieldMetadata,
} from 'twenty-shared/utils';

import { computeMorphOrRelationFieldJoinColumnName } from 'src/engine/metadata-modules/field-metadata/utils/compute-morph-or-relation-field-join-column-name.util';
import { isFieldMetadataSettingsOfType } from 'src/engine/metadata-modules/field-metadata/utils/is-field-metadata-settings-of-type.util';
import { belongsToTwentyStandardApp } from 'src/engine/metadata-modules/utils/belongs-to-twenty-standard-app.util';
import { transformActorField } from 'src/engine/api/common/common-args-processors/data-arg-processor/transformer-utils/transform-actor-field.util';
import { transformAddressField } from 'src/engine/api/common/common-args-processors/data-arg-processor/transformer-utils/transform-address-field.util';
import { transformArrayField } from 'src/engine/api/common/common-args-processors/data-arg-processor/transformer-utils/transform-array-field.util';
import { transformAvatarField } from 'src/engine/api/common/common-args-processors/data-arg-processor/transformer-utils/transform-avatar-field.util';
import { transformCurrencyField } from 'src/engine/api/common/common-args-processors/data-arg-processor/transformer-utils/transform-currency-field.util';
import { transformFullNameField } from 'src/engine/api/common/common-args-processors/data-arg-processor/transformer-utils/transform-full-name-field.util';
import { transformIconField } from 'src/engine/api/common/common-args-processors/data-arg-processor/transformer-utils/transform-icon-field.util';
import { transformNumericField } from 'src/engine/api/common/common-args-processors/data-arg-processor/transformer-utils/transform-numeric-field.util';
import { transformRawJsonField } from 'src/engine/api/common/common-args-processors/data-arg-processor/transformer-utils/transform-raw-json-field.util';
import { transformTextField } from 'src/engine/api/common/common-args-processors/data-arg-processor/transformer-utils/transform-text-field.util';
import { isRelationNestedOperation } from 'src/engine/api/common/common-args-processors/data-arg-processor/utils/is-relation-nested-operation.util';
import { validateActorFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-actor-field-or-throw.util';
import { validateAddressFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-address-field-or-throw.util';
import { validateArrayFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-array-field-or-throw.util';
import { validateAvatarFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-avatar-field-or-throw.util';
import { validateBooleanFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-boolean-field-or-throw.util';
import { validateCurrencyFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-currency-field-or-throw.util';
import { validateDateFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-date-field-or-throw.util';
import { validateDateTimeFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-date-time-field-or-throw.util';
import { validateEmailsFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-emails-field-or-throw.util';
import { validateFilesFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-files-field-or-throw.util';
import { validateFullNameFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-full-name-field-or-throw.util';
import { validateIconFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-icon-field-or-throw.util';
import { validateLinksFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-links-field-or-throw.util';
import { validateMultiSelectFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-multi-select-field-or-throw.util';
import { validateNumberFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-number-field-or-throw.util';
import { validateNumericFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-numeric-field-or-throw.util';
import { validateOverriddenPositionFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-overridden-position-field-or-throw.util';
import { validatePhonesFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-phones-field-or-throw.util';
import { validateRatingAndSelectFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-rating-and-select-field-or-throw.util';
import { validateRawJsonFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-raw-json-field-or-throw.util';
import { validateRichTextFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-rich-text-field-or-throw.util';
import { validateTextFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-text-field-or-throw.util';
import { validateUUIDFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-uuid-field-or-throw.util';
import {
  CommonQueryRunnerException,
  CommonQueryRunnerExceptionCode,
} from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';
import { STANDARD_ERROR_MESSAGE } from 'src/engine/constants/standard-error-message.constant';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { RecordPositionService } from 'src/engine/core-modules/record-position/services/record-position.service';
import { transformEmailsValue } from 'src/engine/core-modules/record-transformer/utils/transform-emails-value.util';
import { transformLinksValue } from 'src/engine/core-modules/record-transformer/utils/transform-links-value.util';
import { transformPhonesValue } from 'src/engine/core-modules/record-transformer/utils/transform-phones-value.util';
import { transformRichTextFieldValue } from 'src/engine/core-modules/record-transformer/utils/transform-rich-text-field-value.util';
import { WorkspaceNotFoundDefaultError } from 'src/engine/core-modules/workspace/workspace.exception';
import { FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FieldMetadataEntity } from 'src/engine/metadata-modules/field-metadata/field-metadata.entity';
import { computeResolvedOptionsByFieldMetadataId } from 'src/engine/metadata-modules/flat-field-metadata-option/utils/compute-resolved-options-by-field-metadata-id.util';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { buildFieldMapsFromFlatObjectMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/build-field-maps-from-flat-object-metadata.util';
import { FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class DataArgProcessorService {
  constructor(
    private readonly recordPositionService: RecordPositionService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  async process({
    partialRecordInputs,
    authContext,
    flatObjectMetadata,
    flatFieldMetadataMaps,
    flatObjectMetadataMaps,
    shouldBackfillPositionIfUndefined = true,
  }: {
    partialRecordInputs: Partial<ObjectRecord>[] | undefined;
    authContext: WorkspaceAuthContext;
    flatObjectMetadata: FlatObjectMetadata;
    flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
    flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
    shouldBackfillPositionIfUndefined?: boolean;
  }): Promise<Partial<ObjectRecord>[]> {
    if (!isDefined(partialRecordInputs)) {
      return [];
    }

    const workspace = authContext.workspace;

    assertIsDefinedOrThrow(workspace, WorkspaceNotFoundDefaultError);

    const { fieldIdByName, fieldIdByJoinColumnName } =
      buildFieldMapsFromFlatObjectMetadata(
        flatFieldMetadataMaps,
        flatObjectMetadata,
      );

    const overriddenPositionRecords =
      await this.recordPositionService.overridePositionOnRecords({
        partialRecordInputs: partialRecordInputs,
        workspaceId: workspace.id,
        objectMetadata: {
          isCustom: !belongsToTwentyStandardApp(flatObjectMetadata),
          nameSingular: flatObjectMetadata.nameSingular,
          fieldIdByName,
        },
        shouldBackfillPositionIfUndefined,
      });

    const { flatFieldMetadataOptionMaps } =
      await this.workspaceCacheService.getOrRecompute(workspace.id, [
        'flatFieldMetadataOptionMaps',
      ]);

    const optionsByFieldMetadataId = computeResolvedOptionsByFieldMetadataId({
      flatFieldMetadataMaps,
      flatFieldMetadataOptionMaps,
    });

    const processedRecords: Partial<ObjectRecord>[] = [];

    for (const record of overriddenPositionRecords) {
      const processedRecord: Partial<ObjectRecord> = {};

      for (const [key, value] of Object.entries(record)) {
        const fieldMetadataId =
          fieldIdByName[key] || fieldIdByJoinColumnName[key];

        if (!isDefined(fieldMetadataId)) {
          throw new CommonQueryRunnerException(
            `Object ${flatObjectMetadata.nameSingular} doesn't have any "${key}" field.`,
            CommonQueryRunnerExceptionCode.INVALID_ARGS_DATA,
            { userFriendlyMessage: STANDARD_ERROR_MESSAGE },
          );
        }

        const fieldMetadata =
          findFlatEntityByIdInFlatEntityMaps<OrmFlatFieldMetadata>({
            flatEntityId: fieldMetadataId,
            flatEntityMaps: flatFieldMetadataMaps,
          });

        if (!fieldMetadata) {
          throw new CommonQueryRunnerException(
            `Field metadata not found for field ${key}`,
            CommonQueryRunnerExceptionCode.INVALID_ARGS_DATA,
            { userFriendlyMessage: STANDARD_ERROR_MESSAGE },
          );
        }

        if (
          !isDefined(fieldMetadata.defaultValue) &&
          !fieldMetadata.isNullable &&
          isNull(value)
        ) {
          throw new CommonQueryRunnerException(
            `Field ${key} is not nullable and has no default value.`,
            CommonQueryRunnerExceptionCode.INVALID_ARGS_DATA,
            { userFriendlyMessage: msg`A required field is missing.` },
          );
        }

        if (isUndefined(value)) {
          continue;
        }

        if (isFormulaFieldMetadata(fieldMetadata)) {
          throw new CommonQueryRunnerException(
            `${key} is a formula field and does not support write operations`,
            CommonQueryRunnerExceptionCode.INVALID_ARGS_DATA,
            { userFriendlyMessage: msg`A formula field cannot be edited.` },
          );
        }

        processedRecord[key] = await this.processField({
          fieldMetadata,
          key,
          value,
          flatFieldMetadataMaps,
          flatObjectMetadataMaps,
          optionsByFieldMetadataId,
        });
      }
      processedRecords.push(processedRecord);
    }

    return processedRecords;
  }

  private async processField({
    fieldMetadata,
    key,
    value,
    flatFieldMetadataMaps,
    flatObjectMetadataMaps,
    optionsByFieldMetadataId,
  }: {
    fieldMetadata: OrmFlatFieldMetadata;
    key: string;
    value: unknown;
    flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
    flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
    optionsByFieldMetadataId: ReadonlyMap<
      string,
      FieldMetadataEntity['options']
    >;
  }): Promise<unknown> {
    switch (fieldMetadata.type) {
      case FieldMetadataType.POSITION:
        return validateOverriddenPositionFieldOrThrow(value, key);
      case FieldMetadataType.NUMERIC: {
        const validatedValue = validateNumericFieldOrThrow(value, key);

        return transformNumericField(validatedValue);
      }
      case FieldMetadataType.NUMBER: {
        return validateNumberFieldOrThrow(value, key);
      }
      case FieldMetadataType.TEXT: {
        const validatedValue = validateTextFieldOrThrow(value, key);

        return transformTextField(validatedValue);
      }
      case FieldMetadataType.DATE_TIME:
        return validateDateTimeFieldOrThrow(value, key);
      case FieldMetadataType.DATE:
        return validateDateFieldOrThrow(value, key);
      case FieldMetadataType.BOOLEAN:
        return validateBooleanFieldOrThrow(value, key);
      case FieldMetadataType.RATING:
      case FieldMetadataType.SELECT: {
        validateRatingAndSelectFieldOrThrow(
          value,
          key,
          optionsByFieldMetadataId
            .get(fieldMetadata.id)
            ?.map((option) => option.value),
        );

        return value;
      }

      case FieldMetadataType.MULTI_SELECT: {
        const validatedValue = validateMultiSelectFieldOrThrow(
          value,
          key,
          optionsByFieldMetadataId
            .get(fieldMetadata.id)
            ?.map((option) => option.value),
        );

        return transformArrayField(validatedValue);
      }
      case FieldMetadataType.UUID:
        return validateUUIDFieldOrThrow(value, key);
      case FieldMetadataType.ARRAY: {
        const validatedValue = validateArrayFieldOrThrow(value, key);

        return transformArrayField(validatedValue);
      }
      case FieldMetadataType.RAW_JSON: {
        const validatedValue = validateRawJsonFieldOrThrow(value, key);

        return transformRawJsonField(validatedValue);
      }
      case FieldMetadataType.RELATION:
      case FieldMetadataType.MORPH_RELATION: {
        const relationSettings = fieldMetadata.settings as
          | FieldMetadataSettingsMapping['RELATION']
          | FieldMetadataSettingsMapping['MORPH_RELATION'];

        if (relationSettings.relationType === RelationType.ONE_TO_MANY) {
          throw new CommonQueryRunnerException(
            `One-to-many relation ${key} field does not support write operations.`,
            CommonQueryRunnerExceptionCode.INVALID_ARGS_DATA,
            { userFriendlyMessage: STANDARD_ERROR_MESSAGE },
          );
        }

        const joinColumnName = computeMorphOrRelationFieldJoinColumnName({
          name: fieldMetadata.name,
        });

        if (key === joinColumnName) {
          return validateUUIDFieldOrThrow(value, key);
        }

        if (isDefined(joinColumnName) && !isRelationNestedOperation(value)) {
          throw new CommonQueryRunnerException(
            `Relation "${key}" requires create, connect, or disconnect operation`,
            CommonQueryRunnerExceptionCode.INVALID_ARGS_DATA,
            { userFriendlyMessage: STANDARD_ERROR_MESSAGE },
          );
        }

        const connectOperation = value as Record<
          string,
          Record<string, unknown>
        >;
        const connectWhere = connectOperation.connect?.where;

        if (isObject(connectWhere)) {
          const processedWhere = await this.processConnectWhere({
            connectWhere: connectWhere as Record<string, unknown>,
            relationFieldMetadata: fieldMetadata,
            flatFieldMetadataMaps,
            flatObjectMetadataMaps,
            optionsByFieldMetadataId,
          });

          return {
            ...connectOperation,
            connect: {
              ...connectOperation.connect,
              where: processedWhere,
            },
          };
        }

        return value;
      }
      case FieldMetadataType.PHONES: {
        const validatedValue = validatePhonesFieldOrThrow(value, key);

        return transformPhonesValue({ input: validatedValue });
      }
      case FieldMetadataType.EMAILS: {
        const validatedValue = validateEmailsFieldOrThrow(value, key);

        return transformEmailsValue(validatedValue);
      }
      case FieldMetadataType.FILES: {
        const validatedValue = validateFilesFieldOrThrow(
          value,
          key,
          fieldMetadata.settings as FieldMetadataSettingsMapping[FieldMetadataType.FILES],
        );

        return transformRawJsonField(validatedValue);
      }
      case FieldMetadataType.FULL_NAME: {
        const validatedValue = validateFullNameFieldOrThrow(value, key);

        return transformFullNameField(validatedValue);
      }
      case FieldMetadataType.ICON: {
        const validatedValue = validateIconFieldOrThrow({
          value,
          fieldName: key,
        });

        return transformIconField(validatedValue);
      }
      case FieldMetadataType.AVATAR: {
        const validatedValue = validateAvatarFieldOrThrow({
          value,
          fieldName: key,
          settings: isFieldMetadataSettingsOfType(
            fieldMetadata.settings,
            FieldMetadataType.AVATAR,
          )
            ? fieldMetadata.settings
            : null,
        });

        return transformAvatarField(validatedValue);
      }

      case FieldMetadataType.ADDRESS: {
        const validatedValue = validateAddressFieldOrThrow(value, key);

        return transformAddressField(validatedValue);
      }
      case FieldMetadataType.CURRENCY: {
        const validatedValue = validateCurrencyFieldOrThrow(value, key);

        return transformCurrencyField(validatedValue);
      }
      case FieldMetadataType.ACTOR: {
        const validatedValue = validateActorFieldOrThrow(value, key);

        return transformActorField(validatedValue);
      }
      case FieldMetadataType.RICH_TEXT: {
        const validatedValue = validateRichTextFieldOrThrow(value, key);

        return transformRichTextFieldValue(validatedValue);
      }
      case FieldMetadataType.LINKS: {
        const settings = isFieldMetadataSettingsOfType(
          fieldMetadata.settings,
          FieldMetadataType.LINKS,
        )
          ? fieldMetadata.settings
          : null;

        const validatedValue = validateLinksFieldOrThrow({
          value,
          fieldName: key,
          linksVariant: settings?.type,
        });

        return transformLinksValue({ input: validatedValue, settings });
      }
      case FieldMetadataType.TS_VECTOR:
        throw new CommonQueryRunnerException(
          `${key} ${fieldMetadata.type}-typed field does not support write operations`,
          CommonQueryRunnerExceptionCode.INVALID_ARGS_DATA,
          { userFriendlyMessage: STANDARD_ERROR_MESSAGE },
        );
      default:
        assertUnreachable(
          fieldMetadata.type,
          'Should never occur, add validator for new field type',
        );
    }
  }

  private async processConnectWhere({
    connectWhere,
    relationFieldMetadata,
    flatFieldMetadataMaps,
    flatObjectMetadataMaps,
    optionsByFieldMetadataId,
  }: {
    connectWhere: Record<string, unknown>;
    relationFieldMetadata: OrmFlatFieldMetadata;
    flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
    flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
    optionsByFieldMetadataId: ReadonlyMap<
      string,
      FieldMetadataEntity['options']
    >;
  }): Promise<Record<string, unknown>> {
    if (!isDefined(relationFieldMetadata.relationTargetObjectMetadataId)) {
      throw new CommonQueryRunnerException(
        `Relation target object metadata id not found for field ${relationFieldMetadata.name}`,
        CommonQueryRunnerExceptionCode.INVALID_ARGS_DATA,
        { userFriendlyMessage: STANDARD_ERROR_MESSAGE },
      );
    }

    const targetObjectMetadata =
      findFlatEntityByIdInFlatEntityMaps<FlatObjectMetadata>({
        flatEntityId: relationFieldMetadata.relationTargetObjectMetadataId,
        flatEntityMaps: flatObjectMetadataMaps,
      });

    if (!isDefined(targetObjectMetadata)) {
      throw new CommonQueryRunnerException(
        `Relation target object metadata not found for field ${relationFieldMetadata.name}`,
        CommonQueryRunnerExceptionCode.INVALID_ARGS_DATA,
        { userFriendlyMessage: STANDARD_ERROR_MESSAGE },
      );
    }

    const { fieldIdByName } = buildFieldMapsFromFlatObjectMetadata(
      flatFieldMetadataMaps,
      targetObjectMetadata,
    );

    const processedWhere: Record<string, unknown> = {};

    for (const [whereKey, whereValue] of Object.entries(connectWhere)) {
      const fieldId = fieldIdByName[whereKey];

      if (!isDefined(fieldId)) {
        processedWhere[whereKey] = whereValue;
        continue;
      }

      const whereFieldMetadata =
        findFlatEntityByIdInFlatEntityMaps<OrmFlatFieldMetadata>({
          flatEntityId: fieldId,
          flatEntityMaps: flatFieldMetadataMaps,
        });

      if (!isDefined(whereFieldMetadata)) {
        processedWhere[whereKey] = whereValue;
        continue;
      }

      try {
        const processedValue = await this.processField({
          fieldMetadata: whereFieldMetadata,
          key: whereKey,
          value: whereValue,
          flatFieldMetadataMaps,
          flatObjectMetadataMaps,
          optionsByFieldMetadataId,
        });

        // Only keep original keys — processField may add null subfields that alter WHERE semantics
        if (isObject(whereValue) && isObject(processedValue)) {
          const originalKeys = new Set(Object.keys(whereValue));

          processedWhere[whereKey] = Object.fromEntries(
            Object.entries(processedValue).filter(([k]) => originalKeys.has(k)),
          );
        } else {
          processedWhere[whereKey] = processedValue;
        }
      } catch {
        processedWhere[whereKey] = whereValue;
      }
    }

    return processedWhere;
  }
}
