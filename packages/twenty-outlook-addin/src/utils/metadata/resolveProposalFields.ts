import { isDefined } from 'twenty-shared/utils';
import { type ObjectMetadata } from '../../types/ObjectMetadata';
import { type ProposalField } from '../../types/ProposalField';
import { findRelationField } from './findRelationField';
import { formatOptionValues } from './formatOptionValues';

type FetchRecordLabel = (input: {
  objectMetadata: ObjectMetadata;
  recordId: string;
}) => Promise<string | null>;

const resolveField = async ({
  field,
  objectMetadata,
  objectMetadataItems,
  fetchRecordLabel,
}: {
  field: ProposalField;
  objectMetadata: ObjectMetadata;
  objectMetadataItems: ObjectMetadata[];
  fetchRecordLabel: FetchRecordLabel;
}): Promise<ProposalField> => {
  const metadataField = objectMetadata.fieldsList.find(
    ({ name }) => name === field.name,
  );

  if (isDefined(metadataField)) {
    const optionLabels = isDefined(metadataField.options)
      ? formatOptionValues({
          rawValue: field.rawValue,
          options: metadataField.options,
        })
      : null;

    return {
      ...field,
      label: metadataField.label,
      value: optionLabels ?? field.value,
    };
  }

  const relationField = findRelationField({
    objectMetadata,
    argumentName: field.name,
  });
  const targetObjectMetadata = objectMetadataItems.find(
    ({ nameSingular }) =>
      nameSingular ===
      relationField?.relation?.targetObjectMetadata.nameSingular,
  );

  if (!isDefined(relationField)) {
    return field;
  }

  if (!isDefined(targetObjectMetadata) || typeof field.rawValue !== 'string') {
    return { ...field, label: relationField.label };
  }

  const recordLabel = await fetchRecordLabel({
    objectMetadata: targetObjectMetadata,
    recordId: field.rawValue,
  }).catch(() => null);

  return {
    ...field,
    label: relationField.label,
    value: recordLabel ?? field.value,
  };
};

export const resolveProposalFields = ({
  fields,
  objectName,
  objectMetadataItems,
  fetchRecordLabel,
}: {
  fields: ProposalField[];
  objectName: string;
  objectMetadataItems: ObjectMetadata[];
  fetchRecordLabel: FetchRecordLabel;
}): Promise<ProposalField[]> => {
  const objectMetadata = objectMetadataItems.find(
    ({ nameSingular }) => nameSingular === objectName,
  );

  if (!isDefined(objectMetadata)) {
    return Promise.resolve(fields);
  }

  return Promise.all(
    fields.map((field) =>
      resolveField({
        field,
        objectMetadata,
        objectMetadataItems,
        fetchRecordLabel,
      }),
    ),
  );
};
