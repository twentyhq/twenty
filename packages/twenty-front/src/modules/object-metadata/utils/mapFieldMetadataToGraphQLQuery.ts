import { mapObjectMetadataToGraphQLQuery } from '@/object-metadata/utils/mapObjectMetadataToGraphQLQuery';

import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getObjectPermissionsForObject } from '@/object-metadata/utils/getObjectPermissionsForObject';
import {
  FieldMetadataType,
  type ObjectRecordsPermissions,
  type RecordGqlFields,
  RelationType,
} from 'twenty-shared/types';
import { isNonCompositeField } from '@/object-record/object-filter-dropdown/utils/isNonCompositeField';
import {
  canAccessThroughAllRecordsOrRlsPermission,
  computeMorphRelationGqlFieldName,
  computeRelationGqlFieldJoinColumnName,
  isDefined,
  isEmptyObject,
  isNonEmptyArray,
} from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';

type MapFieldMetadataToGraphQLQueryArgs = {
  objectMetadataItems: EnrichedObjectMetadataItem[];
  gqlField: string;
  fieldMetadata: Pick<
    FieldMetadataItem,
    'name' | 'type' | 'relation' | 'morphRelations' | 'settings'
  >;
  relationRecordGqlFields?: RecordGqlFields;
  relationConnectionGqlFieldNames?: string[];
  computeReferences?: boolean;
  objectPermissionsByObjectMetadataId: Record<string, ObjectRecordsPermissions>;
};
// TODO: change ObjectMetadataItems mock before refactoring with relation computed field
export const mapFieldMetadataToGraphQLQuery = ({
  objectMetadataItems,
  gqlField,
  fieldMetadata,
  relationRecordGqlFields,
  relationConnectionGqlFieldNames = [],
  computeReferences = false,
  objectPermissionsByObjectMetadataId,
}: MapFieldMetadataToGraphQLQueryArgs): string => {
  const fieldType = fieldMetadata.type;

  const fieldIsNonCompositeField = isNonCompositeField(fieldType);

  if (fieldIsNonCompositeField) {
    return gqlField;
  }

  // We could factorize morph relation fields mapping to be passing through the RELATION handler too as now they share
  // the same name and join column name logic
  if (
    fieldType === FieldMetadataType.MORPH_RELATION &&
    (fieldMetadata.settings?.relationType === RelationType.ONE_TO_MANY ||
      fieldMetadata.settings?.relationType === RelationType.MANY_TO_ONE)
  ) {
    let gqlMorphField = '';
    for (const morphRelation of fieldMetadata.morphRelations ?? []) {
      const relationFieldName = computeMorphRelationGqlFieldName({
        fieldName: fieldMetadata.name,
        relationType: fieldMetadata.settings?.relationType,
        targetObjectMetadataNameSingular:
          morphRelation.targetObjectMetadata.nameSingular,
        targetObjectMetadataNamePlural:
          morphRelation.targetObjectMetadata.namePlural,
      });
      const relationMetadataItem = objectMetadataItems.find(
        (objectMetadataItem) =>
          objectMetadataItem.id === morphRelation.targetObjectMetadata.id,
      );

      if (!isDefined(relationMetadataItem)) {
        continue;
      }

      if (
        isDefined(objectPermissionsByObjectMetadataId) &&
        isDefined(relationMetadataItem.id)
      ) {
        if (!isDefined(morphRelation.targetObjectMetadata.id)) {
          throw new Error(
            doNotTranslate(
              `Target object metadata id not found with field metadata ${fieldMetadata.name}`,
            ),
          );
        }

        const objectPermission = getObjectPermissionsForObject(
          objectPermissionsByObjectMetadataId,
          morphRelation.targetObjectMetadata.id,
        );

        if (
          !canAccessThroughAllRecordsOrRlsPermission({
            objectRecordsPermissions: objectPermission,
            operationType: 'read',
          })
        ) {
          continue;
        }
      }

      if (fieldMetadata.settings?.relationType === RelationType.ONE_TO_MANY) {
        if (gqlField !== relationFieldName) {
          continue;
        }

        gqlMorphField += doNotTranslate(`${relationFieldName}
{
  edges {
    node ${mapObjectMetadataToGraphQLQuery({
      objectMetadataItems,
      objectMetadataItem: relationMetadataItem,
      recordGqlFields: relationRecordGqlFields,
      computeReferences,
      isRootLevel: false,
      objectPermissionsByObjectMetadataId,
    })}
  }
}`);
      }

      if (fieldMetadata.settings?.relationType === RelationType.MANY_TO_ONE) {
        if (gqlField === `${relationFieldName}Id`) {
          gqlMorphField += `${gqlField}
    `;
          continue;
        }

        if (gqlField !== relationFieldName) {
          continue;
        }

        gqlMorphField += `${relationFieldName}
${mapObjectMetadataToGraphQLQuery({
  objectMetadataItems,
  objectMetadataItem: relationMetadataItem,
  recordGqlFields: relationRecordGqlFields,
  computeReferences,
  isRootLevel: false,
  objectPermissionsByObjectMetadataId,
})}`;
      }
    }
    return `${gqlMorphField}`;
  }

  if (
    fieldType === FieldMetadataType.RELATION &&
    fieldMetadata.relation?.type === RelationType.MANY_TO_ONE
  ) {
    const relationMetadataItem = objectMetadataItems.find(
      (objectMetadataItem) =>
        objectMetadataItem.id ===
        fieldMetadata.relation?.targetObjectMetadata.id,
    );

    if (!isDefined(relationMetadataItem)) {
      return '';
    }

    if (
      isDefined(objectPermissionsByObjectMetadataId) &&
      isDefined(relationMetadataItem.id)
    ) {
      if (!isDefined(fieldMetadata.relation?.targetObjectMetadata.id)) {
        throw new Error(
          doNotTranslate(
            `Target object metadata id not found with field metadata ${fieldMetadata.name}`,
          ),
        );
      }

      const objectPermission = getObjectPermissionsForObject(
        objectPermissionsByObjectMetadataId,
        fieldMetadata.relation?.targetObjectMetadata.id,
      );

      if (
        !canAccessThroughAllRecordsOrRlsPermission({
          objectRecordsPermissions: objectPermission,
          operationType: 'read',
        })
      ) {
        return '';
      }
    }

    if (
      gqlField ===
      computeRelationGqlFieldJoinColumnName({ name: fieldMetadata.name })
    ) {
      return `${gqlField}`;
    }

    return `${gqlField}
${mapObjectMetadataToGraphQLQuery({
  objectMetadataItems,
  objectMetadataItem: relationMetadataItem,
  recordGqlFields: relationRecordGqlFields,
  computeReferences: computeReferences,
  isRootLevel: false,
  objectPermissionsByObjectMetadataId,
})}`;
  }

  if (
    fieldType === FieldMetadataType.RELATION &&
    fieldMetadata.relation?.type === RelationType.ONE_TO_MANY
  ) {
    const relationMetadataItem = objectMetadataItems.find(
      (objectMetadataItem) =>
        objectMetadataItem.id ===
        fieldMetadata.relation?.targetObjectMetadata.id,
    );

    if (!isDefined(relationMetadataItem)) {
      return '';
    }

    if (
      isDefined(objectPermissionsByObjectMetadataId) &&
      isDefined(relationMetadataItem.id)
    ) {
      if (!isDefined(fieldMetadata.relation?.targetObjectMetadata.id)) {
        throw new Error(
          doNotTranslate(
            `Target object metadata id not found with field metadata ${fieldMetadata.name}`,
          ),
        );
      }

      const objectPermission = getObjectPermissionsForObject(
        objectPermissionsByObjectMetadataId,
        fieldMetadata.relation?.targetObjectMetadata.id,
      );

      if (
        !canAccessThroughAllRecordsOrRlsPermission({
          objectRecordsPermissions: objectPermission,
          operationType: 'read',
        })
      ) {
        return '';
      }
    }

    if (
      isNonEmptyArray(relationConnectionGqlFieldNames) &&
      isEmptyObject(relationRecordGqlFields)
    ) {
      return doNotTranslate(
        `${gqlField} { __typename ${relationConnectionGqlFieldNames.join(' ')} }`,
      );
    }

    const connectionFieldsSelection = relationConnectionGqlFieldNames
      .map((connectionGqlFieldName) => `${connectionGqlFieldName}\n  `)
      .join('');

    return doNotTranslate(`${gqlField}
{
  ${connectionFieldsSelection}edges {
    node ${mapObjectMetadataToGraphQLQuery({
      objectMetadataItems,
      objectMetadataItem: relationMetadataItem,
      recordGqlFields: relationRecordGqlFields,
      computeReferences,
      isRootLevel: false,
      objectPermissionsByObjectMetadataId,
    })}
  }
}`);
  }

  if (fieldType === FieldMetadataType.LINKS) {
    return doNotTranslate(`${gqlField}
{
  primaryLinkUrl
  primaryLinkLabel
  secondaryLinks {
    label
    url
  }
}`);
  }

  if (fieldType === FieldMetadataType.CURRENCY) {
    return doNotTranslate(`${gqlField}
{
  amountMicros
  currencyCode
}
    `);
  }

  if (fieldType === FieldMetadataType.FULL_NAME) {
    return doNotTranslate(`${gqlField}
{
  firstName
  lastName
}`);
  }

  if (
    fieldType === FieldMetadataType.AVATAR ||
    fieldType === FieldMetadataType.ICON
  ) {
    return doNotTranslate(`${gqlField}
{
  iconName
  iconColor
  emoji
  backgroundColor
  files {
    fileId
    label
    extension
    url
  }
}`);
  }

  if (fieldType === FieldMetadataType.ADDRESS) {
    return doNotTranslate(`${gqlField}
{
  addressStreet1
  addressStreet2
  addressCity
  addressState
  addressCountry
  addressPostcode
  addressLat
  addressLng
}`);
  }

  if (fieldType === FieldMetadataType.ACTOR) {
    return doNotTranslate(`${gqlField}
{
    source
    workspaceMemberId
    name
    context {
      provider
      applicationId
    }
}`);
  }

  if (fieldType === FieldMetadataType.EMAILS) {
    return doNotTranslate(`${gqlField}
{
  primaryEmail
  additionalEmails
  categories
}`);
  }

  if (fieldType === FieldMetadataType.PHONES) {
    return doNotTranslate(`${gqlField}
    {
      primaryPhoneNumber
      primaryPhoneCountryCode
      primaryPhoneCallingCode
      primaryPhoneCategory
      additionalPhones {
        number
        callingCode
        countryCode
        category
      }
    }`);
  }

  if (fieldType === FieldMetadataType.FILES) {
    return doNotTranslate(`${gqlField}
    {
      fileId
      label
      extension
      url
    }`);
  }

  if (fieldType === FieldMetadataType.RICH_TEXT) {
    return doNotTranslate(`${gqlField}
{
  blocknote
  markdown
  tiptap
  files {
    fileId
    label
    extension
    url
  }
}`);
  }

  return '';
};
