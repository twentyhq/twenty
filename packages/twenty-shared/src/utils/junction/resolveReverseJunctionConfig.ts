import { FieldMetadataType } from '@/types';
import { isDefined } from '@/utils/validation/isDefined';
import {
  type JunctionField,
  type JunctionRelation,
  type JunctionObject,
  type JunctionConfig,
} from './JunctionMetadata';
import { doesFieldMetadataItemMatchFieldMetadataId } from './doesFieldMetadataItemMatchFieldMetadataId';
import { findFieldMetadataItemByFieldMetadataId } from './findFieldMetadataItemByFieldMetadataId';
import { getFieldRelations } from './getFieldRelations';
import { getJunctionConfig } from './getJunctionConfig';
import { hasJunctionTargetFieldId } from './hasJunctionTargetFieldId';
import { isValidJunctionTargetField } from './isValidJunctionTargetField';

type ReverseJunctionConfig<TObject extends JunctionObject> = Extract<
  JunctionConfig<TObject>,
  { isValid: true }
> & {
  isConfiguredOnOwningSide: boolean;
};

type ReverseJunctionConfigResolution<TObject extends JunctionObject> =
  | { status: 'resolved'; junctionConfig: ReverseJunctionConfig<TObject> }
  | { status: 'ambiguous' }
  | { status: 'invalid' }
  | { status: 'not-found' };

type ResolveReverseJunctionConfigArgs<TObject extends JunctionObject> = {
  junctionObjectMetadataId?: string;
  relationTargetFieldMetadataId?: string;
  sourceObjectMetadataId?: string;
  findObject: (id: string) => TObject | undefined;
};

const findRelationByFieldId = ({
  field,
  fieldMetadataId,
  targetObjectMetadataId,
}: {
  field: JunctionField;
  fieldMetadataId: string;
  targetObjectMetadataId: string;
}) =>
  getFieldRelations(field).find(
    (relation) =>
      relation.targetObjectMetadata.id === targetObjectMetadataId &&
      (field.id === fieldMetadataId ||
        relation.sourceFieldMetadata.id === fieldMetadataId),
  );

const findReciprocalField = <TObject extends JunctionObject>({
  junctionField,
  junctionRelation,
  junctionObjectMetadataId,
  findObject,
}: {
  junctionField: JunctionField;
  junctionRelation: JunctionRelation;
  junctionObjectMetadataId: string;
  findObject: (id: string) => TObject | undefined;
}) => {
  const objectMetadataItem = findObject(
    junctionRelation.targetObjectMetadata.id,
  );
  const fieldMetadataItem = findFieldMetadataItemByFieldMetadataId({
    fieldMetadataItems: objectMetadataItem?.fields,
    fieldMetadataId: junctionRelation.targetFieldMetadata.id,
  });
  const reciprocalRelation = isDefined(fieldMetadataItem)
    ? findRelationByFieldId({
        field: fieldMetadataItem,
        fieldMetadataId: junctionRelation.targetFieldMetadata.id,
        targetObjectMetadataId: junctionObjectMetadataId,
      })
    : undefined;

  return isDefined(objectMetadataItem) &&
    isDefined(fieldMetadataItem) &&
    isDefined(reciprocalRelation) &&
    junctionRelation.sourceObjectMetadata.id === junctionObjectMetadataId &&
    reciprocalRelation.sourceObjectMetadata.id === objectMetadataItem.id &&
    doesFieldMetadataItemMatchFieldMetadataId({
      fieldMetadataItem: junctionField,
      fieldMetadataId: reciprocalRelation.targetFieldMetadata.id,
    })
    ? { objectMetadataItem, fieldMetadataItem }
    : undefined;
};

// Following the named inverse fields keeps unrelated workspace fields out of resolution.
export const resolveReverseJunctionConfig = <TObject extends JunctionObject>({
  junctionObjectMetadataId,
  relationTargetFieldMetadataId,
  sourceObjectMetadataId,
  findObject,
}: ResolveReverseJunctionConfigArgs<TObject>): ReverseJunctionConfigResolution<TObject> => {
  if (
    !isDefined(junctionObjectMetadataId) ||
    !isDefined(relationTargetFieldMetadataId) ||
    !isDefined(sourceObjectMetadataId)
  ) {
    return { status: 'not-found' };
  }

  const junctionObjectMetadata = findObject(junctionObjectMetadataId);
  const reverseSourceField = findFieldMetadataItemByFieldMetadataId({
    fieldMetadataItems: junctionObjectMetadata?.fields,
    fieldMetadataId: relationTargetFieldMetadataId,
  });

  if (!isDefined(junctionObjectMetadata) || !isDefined(reverseSourceField)) {
    return { status: 'not-found' };
  }

  const declaredInverseEdges = junctionObjectMetadata.fields.flatMap(
    (targetField) =>
      targetField.id === reverseSourceField.id
        ? []
        : getFieldRelations(targetField).map((relation) => ({
            targetField,
            relation,
            owner: findReciprocalField<TObject>({
              junctionField: targetField,
              junctionRelation: relation,
              junctionObjectMetadataId,
              findObject,
            }),
          })),
  );

  if (!isValidJunctionTargetField({ fieldMetadataItem: reverseSourceField })) {
    const hasConfiguredOwner = declaredInverseEdges.some(
      ({ owner }) =>
        isDefined(owner) &&
        hasJunctionTargetFieldId(owner.fieldMetadataItem.settings) &&
        doesFieldMetadataItemMatchFieldMetadataId({
          fieldMetadataItem: reverseSourceField,
          fieldMetadataId:
            owner.fieldMetadataItem.settings.junctionTargetFieldId,
        }),
    );

    return hasConfiguredOwner ? { status: 'invalid' } : { status: 'not-found' };
  }

  const reverseSourceRelation = findRelationByFieldId({
    field: reverseSourceField,
    fieldMetadataId: relationTargetFieldMetadataId,
    targetObjectMetadataId: sourceObjectMetadataId,
  });

  if (!isDefined(reverseSourceRelation)) {
    return { status: 'invalid' };
  }

  if (
    !isDefined(
      findReciprocalField<TObject>({
        junctionField: reverseSourceField,
        junctionRelation: reverseSourceRelation,
        junctionObjectMetadataId,
        findObject,
      }),
    )
  ) {
    return { status: 'invalid' };
  }

  const configuredCandidates = new Map<
    string,
    ReverseJunctionConfig<TObject>
  >();
  const inferredCandidates = new Map<string, ReverseJunctionConfig<TObject>>();
  let hasInvalidConfiguredCandidate = false;
  let hasInvalidConfiguredCandidateForRequestedReverse = false;
  let hasBrokenDeclaredInverseEdge = false;

  for (const { targetField, relation, owner } of declaredInverseEdges) {
    const isValidTargetField = isValidJunctionTargetField({
      fieldMetadataItem: targetField,
      sourceFieldMetadataId: relationTargetFieldMetadataId,
    });

    if (!isDefined(owner)) {
      hasBrokenDeclaredInverseEdge ||= isValidTargetField;
      continue;
    }

    const ownerSettings = owner.fieldMetadataItem.settings;
    const isConfiguredOnOwningSide = hasJunctionTargetFieldId(ownerSettings);
    const isConfiguredForRequestedReverse =
      isConfiguredOnOwningSide &&
      doesFieldMetadataItemMatchFieldMetadataId({
        fieldMetadataItem: reverseSourceField,
        fieldMetadataId: ownerSettings.junctionTargetFieldId,
      });
    const markInvalidConfiguredCandidate = () => {
      hasInvalidConfiguredCandidate ||= isConfiguredOnOwningSide;
      hasInvalidConfiguredCandidateForRequestedReverse ||=
        isConfiguredForRequestedReverse;
    };

    const junctionConfig = getJunctionConfig<TObject>({
      settings: owner.fieldMetadataItem.settings,
      relationObjectMetadataId: junctionObjectMetadataId,
      relationTargetFieldMetadataId: relation.sourceFieldMetadata.id,
      sourceObjectMetadataId: owner.objectMetadataItem.id,
      findObject,
    });

    if (!junctionConfig?.isValid || !isDefined(junctionConfig.sourceField)) {
      markInvalidConfiguredCandidate();
      continue;
    }

    if (
      !junctionConfig.targetFields.some(
        (field) => field.id === reverseSourceField.id,
      )
    ) {
      continue;
    }

    if (
      !isValidTargetField ||
      junctionConfig.sourceField.id !== targetField.id
    ) {
      markInvalidConfiguredCandidate();
      continue;
    }

    const reverseJunctionConfig: ReverseJunctionConfig<TObject> = {
      junctionObjectMetadata,
      sourceField: reverseSourceField,
      targetFields: [targetField],
      isMorphRelation: targetField.type === FieldMetadataType.MORPH_RELATION,
      isValid: true,
      isConfiguredOnOwningSide,
    };

    (isConfiguredOnOwningSide ? configuredCandidates : inferredCandidates).set(
      targetField.id,
      reverseJunctionConfig,
    );
  }

  if (hasInvalidConfiguredCandidateForRequestedReverse) {
    return { status: 'invalid' };
  }

  if (configuredCandidates.size > 1) {
    return { status: 'ambiguous' };
  }

  const configuredCandidate = configuredCandidates.values().next().value;

  if (isDefined(configuredCandidate)) {
    return { status: 'resolved', junctionConfig: configuredCandidate };
  }

  if (inferredCandidates.size > 1) {
    return { status: 'ambiguous' };
  }

  const inferredCandidate = inferredCandidates.values().next().value;

  if (isDefined(inferredCandidate)) {
    return { status: 'resolved', junctionConfig: inferredCandidate };
  }

  return hasInvalidConfiguredCandidate || hasBrokenDeclaredInverseEdge
    ? { status: 'invalid' }
    : { status: 'not-found' };
};
