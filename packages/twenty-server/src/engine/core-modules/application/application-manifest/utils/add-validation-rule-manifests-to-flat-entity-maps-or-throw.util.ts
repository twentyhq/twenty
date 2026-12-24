/* @license Enterprise */

import { type ValidationRuleManifest } from 'twenty-shared/application';
import {
  type ExpressionNode,
  parseStoredExpressionTree,
  printExpressionNode,
} from 'twenty-shared/expression';
import {
  FieldMetadataType,
  RelationType,
  type ExpressionFieldDescriptor,
} from 'twenty-shared/types';
import {
  buildExpressionFieldPrinter,
  compileValidationRuleExpression,
  isDefined,
  isNonEmptyArray,
  parseExpressionNode,
  resolveExpressionFieldReferences,
} from 'twenty-shared/utils';

import { fromValidationRuleManifestToUniversalFlatValidationRule } from 'src/engine/core-modules/application/application-manifest/converters/from-validation-rule-manifest-to-universal-flat-validation-rule.util';
import { isSavedValidationRuleTreeRenamedFromManifest } from 'src/engine/core-modules/application/application-manifest/utils/is-saved-validation-rule-tree-renamed-from-manifest.util';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { isSystemSideEffectFlatEntity } from 'src/engine/metadata-modules/flat-entity/utils/is-system-side-effect-flat-entity.util';
import { isMorphOrRelationUniversalFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-or-relation-flat-field-metadata.util';
import { buildReservedSystemFlatFieldMetadatasForCustomObject } from 'src/engine/metadata-modules/object-metadata/utils/build-reserved-system-flat-field-metadatas-for-custom-object.util';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';
import { listComputedOnReadFieldsReadByValidationRule } from 'src/engine/metadata-modules/validation-rule/utils/list-computed-on-read-fields-read-by-validation-rule.util';
import { listValidationRuleReadFieldUniversalIdentifiers } from 'src/engine/metadata-modules/validation-rule/utils/list-validation-rule-read-field-universal-identifiers.util';
import { type UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';
import { type UniversalFlatValidationRule } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-validation-rule.type';
import { addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/add-universal-flat-entity-to-universal-flat-entity-maps-through-mutation-or-throw.util';

type ValidationRuleFlatEntityMaps = Pick<
  AllFlatEntityMaps,
  'flatFieldMetadataMaps' | 'flatObjectMetadataMaps'
>;

const isFieldActiveInWorkspace = (field: UniversalFlatFieldMetadata): boolean =>
  resolveEffectiveFlatEntityProperty({
    metadataName: 'fieldMetadata',
    flatEntity: field,
    property: 'isActive',
  });

// The sync keeps a workspace's deactivation of a field this manifest still declares
const isFieldActiveAfterSync = ({
  field,
  existingAllFlatEntityMaps,
}: {
  field: UniversalFlatFieldMetadata;
  existingAllFlatEntityMaps: ValidationRuleFlatEntityMaps;
}): boolean =>
  isFieldActiveInWorkspace(
    existingAllFlatEntityMaps.flatFieldMetadataMaps.byUniversalIdentifier[
      field.universalIdentifier
    ] ?? field,
  );

const groupFieldsByObjectUniversalIdentifier = (
  fields: (UniversalFlatFieldMetadata | undefined)[],
): Map<string, UniversalFlatFieldMetadata[]> => {
  const fieldsByObjectUniversalIdentifier = new Map<
    string,
    UniversalFlatFieldMetadata[]
  >();

  for (const field of fields) {
    if (!isDefined(field)) {
      continue;
    }

    const objectFields =
      fieldsByObjectUniversalIdentifier.get(
        field.objectMetadataUniversalIdentifier,
      ) ?? [];

    objectFields.push(field);
    fieldsByObjectUniversalIdentifier.set(
      field.objectMetadataUniversalIdentifier,
      objectFields,
    );
  }

  return fieldsByObjectUniversalIdentifier;
};

const computeFieldsAfterSync = ({
  ownerFlatApplication,
  inferDeletionFromMissingEntities,
  existingAllFlatEntityMaps,
  toAllUniversalFlatEntityMaps,
}: {
  ownerFlatApplication: Pick<FlatApplication, 'id'>;
  inferDeletionFromMissingEntities: boolean;
  existingAllFlatEntityMaps: ValidationRuleFlatEntityMaps;
  toAllUniversalFlatEntityMaps: ValidationRuleFlatEntityMaps;
}): UniversalFlatFieldMetadata[] => {
  const retainedExistingFields = Object.values(
    existingAllFlatEntityMaps.flatFieldMetadataMaps.byUniversalIdentifier,
  ).filter(
    (field) =>
      isDefined(field) &&
      (field.applicationId !== ownerFlatApplication.id ||
        !inferDeletionFromMissingEntities ||
        isSystemSideEffectFlatEntity(field)),
  );
  const reservedFieldsOfNewObjects = Object.values(
    toAllUniversalFlatEntityMaps.flatObjectMetadataMaps.byUniversalIdentifier,
  ).flatMap((flatObjectMetadata) =>
    isDefined(flatObjectMetadata) &&
    !isDefined(
      existingAllFlatEntityMaps.flatObjectMetadataMaps.byUniversalIdentifier[
        flatObjectMetadata.universalIdentifier
      ],
    )
      ? Object.values(
          buildReservedSystemFlatFieldMetadatasForCustomObject({
            flatObjectMetadata,
          }),
        )
      : [],
  );

  return Object.values(
    Object.fromEntries(
      [
        ...retainedExistingFields,
        ...reservedFieldsOfNewObjects,
        ...Object.values(
          toAllUniversalFlatEntityMaps.flatFieldMetadataMaps
            .byUniversalIdentifier,
        ),
      ]
        .filter(isDefined)
        .map((field) => [field.universalIdentifier, field]),
    ),
  );
};

const toScalarFieldDescriptor = (
  field: UniversalFlatFieldMetadata,
): ExpressionFieldDescriptor => ({
  name: field.name,
  type: field.type,
  universalIdentifier: field.universalIdentifier,
});

const buildFieldDescriptors = ({
  objectUniversalIdentifier,
  activeFieldsByObjectUniversalIdentifier,
}: {
  objectUniversalIdentifier: string;
  activeFieldsByObjectUniversalIdentifier: Map<
    string,
    UniversalFlatFieldMetadata[]
  >;
}): ExpressionFieldDescriptor[] =>
  (
    activeFieldsByObjectUniversalIdentifier.get(objectUniversalIdentifier) ?? []
  ).map((field) => {
    if (
      !isMorphOrRelationUniversalFlatFieldMetadata(field) ||
      field.type !== FieldMetadataType.RELATION
    ) {
      return toScalarFieldDescriptor(field);
    }

    const relationType = field.universalSettings?.relationType;
    const relationTargetObjectUniversalIdentifier =
      field.relationTargetObjectMetadataUniversalIdentifier;

    return {
      ...toScalarFieldDescriptor(field),
      relationType,
      relationTargetFields:
        relationType === RelationType.MANY_TO_ONE &&
        isDefined(relationTargetObjectUniversalIdentifier)
          ? (
              activeFieldsByObjectUniversalIdentifier.get(
                relationTargetObjectUniversalIdentifier,
              ) ?? []
            ).map(toScalarFieldDescriptor)
          : undefined,
    };
  });

// The field-deletion side effect already detached this link, so the manifest must not restore it
const isErrorFieldDetachedByWorkspace = ({
  validationRuleManifest: { errorFieldUniversalIdentifier },
  existingFlatValidationRule,
  existingAllFlatEntityMaps,
  toAllUniversalFlatEntityMaps,
}: {
  validationRuleManifest: Pick<
    ValidationRuleManifest,
    'errorFieldUniversalIdentifier'
  >;
  existingFlatValidationRule:
    | Pick<UniversalFlatValidationRule, 'errorFieldMetadataUniversalIdentifier'>
    | undefined;
  existingAllFlatEntityMaps: ValidationRuleFlatEntityMaps;
  toAllUniversalFlatEntityMaps: ValidationRuleFlatEntityMaps;
}): boolean =>
  isDefined(errorFieldUniversalIdentifier) &&
  isDefined(existingFlatValidationRule) &&
  !isDefined(
    existingFlatValidationRule.errorFieldMetadataUniversalIdentifier,
  ) &&
  !isDefined(
    existingAllFlatEntityMaps.flatFieldMetadataMaps.byUniversalIdentifier[
      errorFieldUniversalIdentifier
    ],
  ) &&
  !isDefined(
    toAllUniversalFlatEntityMaps.flatFieldMetadataMaps.byUniversalIdentifier[
      errorFieldUniversalIdentifier
    ],
  );

const buildFieldRemovedFromApplicationException = ({
  validationRuleName,
  fieldName,
}: {
  validationRuleName: string;
  fieldName: string;
}): ApplicationException =>
  new ApplicationException(
    `Validation rule "${validationRuleName}" uses the field "${fieldName}", which no longer exists. Update the rule's expression or add the field back to your app.`,
    ApplicationExceptionCode.INVALID_INPUT,
  );

const buildFieldComputedOnReadException = ({
  validationRuleName,
  fieldName,
}: {
  validationRuleName: string;
  fieldName: string;
}): ApplicationException =>
  new ApplicationException(
    `Validation rule "${validationRuleName}" uses the formula "${fieldName}", which is computed on read. Update the rule's expression or compute the formula on save or in the background.`,
    ApplicationExceptionCode.INVALID_INPUT,
  );

const buildTree = ({
  expression,
  fields,
}: {
  expression: string;
  fields: ExpressionFieldDescriptor[];
}): ExpressionNode | null => {
  const parsing = parseExpressionNode(expression);

  return parsing.isValid
    ? resolveExpressionFieldReferences({ node: parsing.node, fields })
    : null;
};

// Only a field the application removed itself fails the sync: the developer can't fix the others
const findReadFieldRemovedFromApplication = ({
  savedTree,
  ownerFlatApplication,
  fieldsAfterSyncByObjectUniversalIdentifier,
  existingAllFlatEntityMaps,
}: {
  savedTree: ExpressionNode;
  ownerFlatApplication: Pick<FlatApplication, 'id'>;
  fieldsAfterSyncByObjectUniversalIdentifier: Map<
    string,
    UniversalFlatFieldMetadata[]
  >;
  existingAllFlatEntityMaps: ValidationRuleFlatEntityMaps;
}): string | undefined => {
  const fieldUniversalIdentifiersAfterSync = new Set(
    [...fieldsAfterSyncByObjectUniversalIdentifier.values()]
      .flat()
      .map((field) => field.universalIdentifier),
  );

  return listValidationRuleReadFieldUniversalIdentifiers({ tree: savedTree })
    .map(
      (fieldUniversalIdentifier) =>
        existingAllFlatEntityMaps.flatFieldMetadataMaps.byUniversalIdentifier[
          fieldUniversalIdentifier
        ],
    )
    .find(
      (existingField) =>
        existingField?.applicationId === ownerFlatApplication.id &&
        !fieldUniversalIdentifiersAfterSync.has(
          existingField.universalIdentifier,
        ),
    )?.name;
};

const resolveValidationRuleTree = ({
  validationRuleManifest,
  existingFlatValidationRule,
  activeFieldsByObjectUniversalIdentifier,
  fieldsAfterSyncByObjectUniversalIdentifier,
  ownerFlatApplication,
  existingAllFlatEntityMaps,
}: {
  validationRuleManifest: Pick<
    ValidationRuleManifest,
    'name' | 'objectUniversalIdentifier' | 'expression'
  >;
  existingFlatValidationRule:
    | Pick<UniversalFlatValidationRule, 'tree' | 'isActive'>
    | undefined;
  activeFieldsByObjectUniversalIdentifier: Map<
    string,
    UniversalFlatFieldMetadata[]
  >;
  fieldsAfterSyncByObjectUniversalIdentifier: Map<
    string,
    UniversalFlatFieldMetadata[]
  >;
  ownerFlatApplication: Pick<FlatApplication, 'id'>;
  existingAllFlatEntityMaps: ValidationRuleFlatEntityMaps;
}): { tree: ExpressionNode | null; isActive: boolean } => {
  const { expression, objectUniversalIdentifier } = validationRuleManifest;
  const activeFields = buildFieldDescriptors({
    objectUniversalIdentifier,
    activeFieldsByObjectUniversalIdentifier,
  });

  if (
    compileValidationRuleExpression({ expression, fields: activeFields })
      .isValid
  ) {
    return {
      tree: buildTree({ expression, fields: activeFields }),
      isActive: existingFlatValidationRule?.isActive ?? true,
    };
  }

  const savedTree = parseStoredExpressionTree({
    tree: existingFlatValidationRule?.tree,
  });

  if (
    isDefined(existingFlatValidationRule) &&
    isDefined(savedTree) &&
    isSavedValidationRuleTreeRenamedFromManifest({
      manifestExpression: expression,
      savedTree,
      ownerFlatApplication,
      existingAllFlatEntityMaps,
    })
  ) {
    const savedExpression = printExpressionNode({
      node: savedTree,
      printField: buildExpressionFieldPrinter({ fields: activeFields }),
    });

    if (
      compileValidationRuleExpression({
        expression: savedExpression,
        fields: activeFields,
      }).isValid
    ) {
      return { tree: savedTree, isActive: existingFlatValidationRule.isActive };
    }

    const removedFieldName = findReadFieldRemovedFromApplication({
      savedTree,
      ownerFlatApplication,
      fieldsAfterSyncByObjectUniversalIdentifier,
      existingAllFlatEntityMaps,
    });

    if (isDefined(removedFieldName)) {
      throw buildFieldRemovedFromApplicationException({
        validationRuleName: validationRuleManifest.name,
        fieldName: removedFieldName,
      });
    }

    return { tree: savedTree, isActive: false };
  }

  const fieldsAfterSync = buildFieldDescriptors({
    objectUniversalIdentifier,
    activeFieldsByObjectUniversalIdentifier:
      fieldsAfterSyncByObjectUniversalIdentifier,
  });
  const compilationWithInactiveFields = compileValidationRuleExpression({
    expression,
    fields: fieldsAfterSync,
  });

  if (!compilationWithInactiveFields.isValid) {
    throw new ApplicationException(
      `Validation rule "${validationRuleManifest.name}" has an invalid expression: ${compilationWithInactiveFields.errorMessage}`,
      ApplicationExceptionCode.INVALID_INPUT,
    );
  }

  return {
    tree: buildTree({ expression, fields: fieldsAfterSync }),
    isActive: false,
  };
};

export const addValidationRuleManifestsToFlatEntityMapsOrThrow = ({
  validationRules,
  ownerFlatApplication,
  inferDeletionFromMissingEntities,
  existingAllFlatEntityMaps,
  toAllUniversalFlatEntityMaps,
  now,
}: {
  validationRules: ValidationRuleManifest[];
  ownerFlatApplication: Pick<FlatApplication, 'id' | 'universalIdentifier'>;
  inferDeletionFromMissingEntities: boolean;
  existingAllFlatEntityMaps: AllFlatEntityMaps;
  toAllUniversalFlatEntityMaps: AllFlatEntityMaps;
  now: string;
}): void => {
  if (validationRules.length === 0) {
    return;
  }

  const fieldsAfterSync = computeFieldsAfterSync({
    ownerFlatApplication,
    inferDeletionFromMissingEntities,
    existingAllFlatEntityMaps,
    toAllUniversalFlatEntityMaps,
  });
  const fieldAfterSyncByUniversalIdentifier = Object.fromEntries(
    fieldsAfterSync.map((field) => [field.universalIdentifier, field]),
  );
  const fieldsAfterSyncByObjectUniversalIdentifier =
    groupFieldsByObjectUniversalIdentifier(fieldsAfterSync);
  const activeFieldsByObjectUniversalIdentifier =
    groupFieldsByObjectUniversalIdentifier(
      fieldsAfterSync.filter((field) =>
        isFieldActiveAfterSync({ field, existingAllFlatEntityMaps }),
      ),
    );

  for (const validationRuleManifest of validationRules) {
    const { objectUniversalIdentifier } = validationRuleManifest;

    const isKnownObject =
      isDefined(
        toAllUniversalFlatEntityMaps.flatObjectMetadataMaps
          .byUniversalIdentifier[objectUniversalIdentifier],
      ) ||
      isDefined(
        existingAllFlatEntityMaps.flatObjectMetadataMaps.byUniversalIdentifier[
          objectUniversalIdentifier
        ],
      );

    if (!isKnownObject) {
      throw new ApplicationException(
        `Validation rule "${validationRuleManifest.name}" references unknown object ${objectUniversalIdentifier}`,
        ApplicationExceptionCode.INVALID_INPUT,
      );
    }

    const existingFlatValidationRule =
      existingAllFlatEntityMaps.flatValidationRuleMaps.byUniversalIdentifier[
        validationRuleManifest.universalIdentifier
      ];

    const { tree, isActive } = resolveValidationRuleTree({
      validationRuleManifest,
      existingFlatValidationRule,
      activeFieldsByObjectUniversalIdentifier,
      ownerFlatApplication,
      fieldsAfterSyncByObjectUniversalIdentifier,
      existingAllFlatEntityMaps,
    });

    const computedOnReadFields = listComputedOnReadFieldsReadByValidationRule({
      tree,
      fieldByUniversalIdentifier: fieldAfterSyncByUniversalIdentifier,
    });
    const ownComputedOnReadField = computedOnReadFields.find(
      (field) =>
        field.applicationUniversalIdentifier ===
        ownerFlatApplication.universalIdentifier,
    );

    if (isActive && isDefined(ownComputedOnReadField)) {
      throw buildFieldComputedOnReadException({
        validationRuleName: validationRuleManifest.name,
        fieldName: ownComputedOnReadField.name,
      });
    }

    const isErrorFieldDetached = isErrorFieldDetachedByWorkspace({
      validationRuleManifest,
      existingFlatValidationRule,
      existingAllFlatEntityMaps,
      toAllUniversalFlatEntityMaps,
    });

    addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
      universalFlatEntity:
        fromValidationRuleManifestToUniversalFlatValidationRule({
          validationRuleManifest: {
            ...validationRuleManifest,
            ...(isErrorFieldDetached
              ? { errorFieldUniversalIdentifier: undefined }
              : {}),
          },
          tree,
          isActive: isActive && !isNonEmptyArray(computedOnReadFields),
          applicationUniversalIdentifier:
            ownerFlatApplication.universalIdentifier,
          now,
        }),
      universalFlatEntityMapsToMutate:
        toAllUniversalFlatEntityMaps.flatValidationRuleMaps,
    });
  }
};
