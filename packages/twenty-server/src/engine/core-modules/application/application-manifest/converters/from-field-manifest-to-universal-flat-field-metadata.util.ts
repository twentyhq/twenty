import { type FieldManifest } from 'twenty-shared/application';
import { isDefined, isFieldMetadataSelectKind } from 'twenty-shared/utils';
import {
  FieldMetadataType,
  RelationOnDeleteAction,
  RelationType,
  type RelationAndMorphRelationFieldMetadataType,
} from 'twenty-shared/types';

import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { AVATAR_FIELD_MAX_NUMBER_OF_FILES } from 'src/engine/metadata-modules/field-metadata/constants/avatar-field-max-number-of-files.constant';
import { type CompositeFieldMetadataType } from 'src/engine/metadata-modules/field-metadata/types/composite-field-metadata-type.type';
import { generateDefaultValue } from 'src/engine/metadata-modules/field-metadata/utils/generate-default-value';
import { isAuditLoggableField } from 'src/engine/metadata-modules/field-metadata/utils/is-audit-loggable-field.util';
import { isCompositeFieldMetadataType } from 'src/engine/metadata-modules/field-metadata/utils/is-composite-field-metadata-type.util';
import { nullifyEmptyCompositeDefaultValue } from 'src/engine/metadata-modules/flat-field-metadata/utils/nullify-empty-composite-default-value.util';
import { sanitizeSelectOptions } from 'src/engine/metadata-modules/flat-field-metadata/utils/sanitize-select-options.util';
import { isMorphOrRelationFieldMetadataType } from 'src/engine/utils/is-morph-or-relation-field-metadata-type.util';
import { type UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';

const isRelationFieldManifest = (
  fieldManifest: FieldManifest,
): fieldManifest is FieldManifest<RelationAndMorphRelationFieldMetadataType> =>
  isMorphOrRelationFieldMetadataType(fieldManifest.type);

const getRelationTargetUniversalIdentifiers = (
  fieldManifest: FieldManifest,
): {
  relationTargetFieldMetadataUniversalIdentifier: string | null;
  relationTargetObjectMetadataUniversalIdentifier: string | null;
} => {
  if (!isRelationFieldManifest(fieldManifest)) {
    return {
      relationTargetFieldMetadataUniversalIdentifier: null,
      relationTargetObjectMetadataUniversalIdentifier: null,
    };
  }

  if (
    !fieldManifest.relationTargetFieldMetadataUniversalIdentifier ||
    !fieldManifest.relationTargetObjectMetadataUniversalIdentifier
  ) {
    throw new ApplicationException(
      `Field "${fieldManifest.name}" is of type ${fieldManifest.type} but is missing relationTargetFieldMetadataUniversalIdentifier or relationTargetObjectMetadataUniversalIdentifier`,
      ApplicationExceptionCode.INVALID_INPUT,
    );
  }

  return {
    relationTargetFieldMetadataUniversalIdentifier:
      fieldManifest.relationTargetFieldMetadataUniversalIdentifier,
    relationTargetObjectMetadataUniversalIdentifier:
      fieldManifest.relationTargetObjectMetadataUniversalIdentifier,
  };
};

const resolveManifestFieldIsSearchable = ({
  fieldManifest,
  objectLabelIdentifierFieldMetadataUniversalIdentifier,
  objectIsSearchable,
}: {
  fieldManifest: FieldManifest;
  objectLabelIdentifierFieldMetadataUniversalIdentifier?: string | null;
  objectIsSearchable?: boolean;
}): boolean => {
  if (isDefined(fieldManifest.isSearchable)) {
    return fieldManifest.isSearchable;
  }

  return (
    (objectIsSearchable ?? true) &&
    fieldManifest.universalIdentifier ===
      objectLabelIdentifierFieldMetadataUniversalIdentifier
  );
};

const resolveManifestFieldOptions = (
  fieldManifest: FieldManifest,
): UniversalFlatFieldMetadata['options'] => {
  if (!isDefined(fieldManifest.options)) {
    return null;
  }

  return isFieldMetadataSelectKind(fieldManifest.type)
    ? sanitizeSelectOptions(fieldManifest.options)
    : fieldManifest.options;
};

const resolveManifestFieldUniversalSettings = ({
  fieldManifest,
  applicationUniversalIdentifier,
  existingObjectApplicationUniversalIdentifier,
}: {
  fieldManifest: FieldManifest;
  applicationUniversalIdentifier: string;
  existingObjectApplicationUniversalIdentifier?: string;
}): UniversalFlatFieldMetadata['universalSettings'] => {
  const isObjectOwnedByAnotherApplication =
    isDefined(existingObjectApplicationUniversalIdentifier) &&
    existingObjectApplicationUniversalIdentifier !==
      applicationUniversalIdentifier;

  if (
    isObjectOwnedByAnotherApplication &&
    isRelationFieldManifest(fieldManifest) &&
    fieldManifest.universalSettings?.relationType ===
      RelationType.MANY_TO_ONE &&
    !isDefined(fieldManifest.universalSettings.onDelete)
  ) {
    return {
      ...fieldManifest.universalSettings,
      onDelete: RelationOnDeleteAction.SET_NULL,
    };
  }

  if (fieldManifest.type === FieldMetadataType.AVATAR) {
    return { maxNumberOfValues: AVATAR_FIELD_MAX_NUMBER_OF_FILES };
  }

  return fieldManifest.universalSettings ?? null;
};

export const fromFieldManifestToUniversalFlatFieldMetadata = ({
  fieldManifest,
  applicationUniversalIdentifier,
  now,
  objectLabelIdentifierFieldMetadataUniversalIdentifier,
  objectIsSearchable,
  existingObjectApplicationUniversalIdentifier,
}: {
  fieldManifest: FieldManifest & {
    objectUniversalIdentifier: string;
  };
  applicationUniversalIdentifier: string;
  now: string;
  objectLabelIdentifierFieldMetadataUniversalIdentifier?: string | null;
  objectIsSearchable?: boolean;
  existingObjectApplicationUniversalIdentifier?: string;
}): UniversalFlatFieldMetadata => {
  const {
    relationTargetFieldMetadataUniversalIdentifier,
    relationTargetObjectMetadataUniversalIdentifier,
  } = getRelationTargetUniversalIdentifiers(fieldManifest);

  const rawDefaultValue =
    fieldManifest.defaultValue ?? generateDefaultValue(fieldManifest.type);
  const defaultValue = isCompositeFieldMetadataType(fieldManifest.type)
    ? nullifyEmptyCompositeDefaultValue({
        defaultValue: rawDefaultValue,
        fieldType: fieldManifest.type as CompositeFieldMetadataType,
      })
    : rawDefaultValue;

  return {
    universalIdentifier: fieldManifest.universalIdentifier,
    applicationUniversalIdentifier,
    type: fieldManifest.type,
    name: fieldManifest.name,
    label: fieldManifest.label,
    description: fieldManifest.description ?? null,
    icon: fieldManifest.icon ?? null,
    overrides: null,
    options: resolveManifestFieldOptions(fieldManifest),
    defaultValue,
    universalSettings: resolveManifestFieldUniversalSettings({
      fieldManifest,
      applicationUniversalIdentifier,
      existingObjectApplicationUniversalIdentifier,
    }),
    formula:
      'formula' in fieldManifest ? (fieldManifest.formula ?? null) : null,
    isActive: true,
    isSystem: false,
    isSystemSideEffect: false,
    isUIEditable: fieldManifest.isUIEditable ?? true,
    disabledFieldPermissionActions:
      fieldManifest.disabledFieldPermissionActions ?? null,
    isNullable: fieldManifest.isNullable ?? true,
    isUnique: fieldManifest.isUnique ?? false,
    isSearchable: resolveManifestFieldIsSearchable({
      fieldManifest,
      objectLabelIdentifierFieldMetadataUniversalIdentifier,
      objectIsSearchable,
    }),
    isAuditLogged:
      fieldManifest.isAuditLogged ?? isAuditLoggableField(fieldManifest),
    isLabelSyncedWithName: fieldManifest.isLabelSyncedWithName ?? false,
    morphId:
      fieldManifest.type === FieldMetadataType.MORPH_RELATION
        ? (fieldManifest.morphId ?? null)
        : null,
    objectMetadataUniversalIdentifier: fieldManifest.objectUniversalIdentifier,
    relationTargetFieldMetadataUniversalIdentifier,
    relationTargetObjectMetadataUniversalIdentifier,
    viewFieldUniversalIdentifiers: [],
    viewFilterUniversalIdentifiers: [],
    fieldPermissionUniversalIdentifiers: [],
    kanbanAggregateOperationViewUniversalIdentifiers: [],
    calendarViewUniversalIdentifiers: [],
    calendarEndViewUniversalIdentifiers: [],
    mainGroupByFieldMetadataViewUniversalIdentifiers: [],
    viewSortUniversalIdentifiers: [],
    searchFieldMetadataUniversalIdentifiers: [],
    fieldMetadataOptionUniversalIdentifiers: [],
    rowLevelPermissionPredicateUniversalIdentifiers: [],
    relationRowLevelPermissionPredicateUniversalIdentifiers: [],
    workspaceMemberRowLevelPermissionPredicateUniversalIdentifiers: [],
    createdAt: now,
    updatedAt: now,
  };
};
