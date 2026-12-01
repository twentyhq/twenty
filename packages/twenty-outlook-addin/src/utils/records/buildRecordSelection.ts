import { isDefined } from 'twenty-shared/utils';
import { COMPOSITE_FIELD_SELECTIONS } from '../../constants/COMPOSITE_FIELD_SELECTIONS';
import { doNotTranslate } from 'twenty-shared/i18n';
import { type ObjectMetadata } from '../../types/ObjectMetadata';
import { buildLabelSelection } from '../metadata/buildLabelSelection';
import { getLabelIdentifierField } from '../metadata/getLabelIdentifierField';
import { findObjectMetadata } from './findObjectMetadata';
import { isDisplayedField } from './isDisplayedField';

// Related records are read only as far as their name: the page links to them instead
const buildRelatedRecordSelection = ({
  objectMetadataItems,
  targetObjectName,
}: {
  objectMetadataItems: ObjectMetadata[];
  targetObjectName: string;
}): string | null => {
  const targetObjectMetadata = findObjectMetadata({
    objectMetadataItems,
    objectName: targetObjectName,
  });
  const labelSelection = !isDefined(targetObjectMetadata)
    ? null
    : buildLabelSelection(targetObjectMetadata);

  return !isDefined(labelSelection)
    ? null
    : doNotTranslate(`{ id ${labelSelection} }`);
};

export const buildRecordSelection = ({
  objectMetadata,
  objectMetadataItems,
}: {
  objectMetadata: ObjectMetadata;
  objectMetadataItems: ObjectMetadata[];
}): string => {
  const fieldSelections = objectMetadata.fieldsList
    .filter(isDisplayedField)
    .map((field) => {
      if (!isDefined(field.relation)) {
        const compositeSelection = COMPOSITE_FIELD_SELECTIONS[field.type];

        return !isDefined(compositeSelection)
          ? field.name
          : `${field.name} ${compositeSelection}`;
      }

      const targetObjectMetadata = findObjectMetadata({
        objectMetadataItems,
        objectName: field.relation.targetObjectMetadata.nameSingular,
      });

      // mapRecordDetails drops lists of system records, so they are not fetched either
      if (
        field.relation.type === 'ONE_TO_MANY' &&
        (targetObjectMetadata?.isSystem ?? true)
      ) {
        return null;
      }

      const relatedSelection = buildRelatedRecordSelection({
        objectMetadataItems,
        targetObjectName: field.relation.targetObjectMetadata.nameSingular,
      });

      if (!isDefined(relatedSelection)) {
        return null;
      }

      return field.relation.type === 'ONE_TO_MANY'
        ? doNotTranslate(
            `${field.name} { totalCount edges { node ${relatedSelection} } }`,
          )
        : `${field.name} ${relatedSelection}`;
    })
    .filter(isDefined);

  // The name heads the page even when its field type is not one shown as a row, such as UUID
  const labelField = getLabelIdentifierField(objectMetadata);
  const labelSelection =
    isDefined(labelField) && !isDisplayedField(labelField)
      ? buildLabelSelection(objectMetadata)
      : null;

  // System field, so not displayed as a row, but the page shows when the record was added
  const hasCreatedAt = objectMetadata.fieldsList.some(
    ({ name }) => name === 'createdAt',
  );

  return doNotTranslate(
    [
      'id',
      ...(hasCreatedAt ? ['createdAt'] : []),
      ...(isDefined(labelSelection) ? [labelSelection] : []),
      ...fieldSelections,
    ].join(' '),
  );
};
