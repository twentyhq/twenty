import { isNonEmptyString, isObject } from '@sniptt/guards';

import { type ObjectMetadata } from '../../types/ObjectMetadata';
import {
  type RecordDetails,
  type RecordFieldValue,
  type RecordRelationList,
} from '../../types/RecordDetails';
import { isDefined } from 'twenty-shared/utils';
import { findObjectMetadata } from './findObjectMetadata';
import { formatRecordFieldValue } from './formatRecordFieldValue';
import { isDisplayedField } from './isDisplayedField';
import { toRecordSummary } from './toRecordSummary';

const readEmails = (value: unknown): string[] => {
  if (!isObject(value)) {
    return [];
  }

  const { primaryEmail, additionalEmails } = value as Record<string, unknown>;

  return [
    primaryEmail,
    ...(Array.isArray(additionalEmails) ? additionalEmails : []),
  ].filter(isNonEmptyString);
};

const readPhone = (value: unknown): string | null => {
  if (!isObject(value)) {
    return null;
  }

  const { primaryPhoneNumber, primaryPhoneCallingCode } = value as Record<
    string,
    unknown
  >;

  if (!isNonEmptyString(primaryPhoneNumber)) {
    return null;
  }

  return isNonEmptyString(primaryPhoneCallingCode)
    ? `${primaryPhoneCallingCode} ${primaryPhoneNumber}`
    : primaryPhoneNumber;
};

const readConnectionNodes = (value: unknown): Record<string, unknown>[] => {
  if (!isObject(value) || !('edges' in value) || !Array.isArray(value.edges)) {
    return [];
  }

  return value.edges
    .map((edge: unknown) =>
      isObject(edge) && 'node' in edge && isObject(edge.node)
        ? (edge.node as Record<string, unknown>)
        : null,
    )
    .filter(isDefined);
};

export const mapRecordDetails = ({
  objectMetadata,
  objectMetadataItems,
  record,
}: {
  objectMetadata: ObjectMetadata;
  objectMetadataItems: ObjectMetadata[];
  record: Record<string, unknown>;
}): RecordDetails => {
  const fields: RecordFieldValue[] = [];
  const relations: RecordRelationList[] = [];
  const emails: string[] = [];
  const phones: string[] = [];

  for (const field of objectMetadata.fieldsList.filter(isDisplayedField)) {
    const rawValue = record[field.name];

    if (field.id === objectMetadata.labelIdentifierFieldMetadataId) {
      continue;
    }

    if (field.type === 'EMAILS') {
      emails.push(...readEmails(rawValue));
    }

    if (field.type === 'PHONES') {
      const phone = readPhone(rawValue);

      if (isDefined(phone)) {
        phones.push(phone);
      }
    }

    if (!isDefined(field.relation)) {
      const value = formatRecordFieldValue(field, rawValue);

      if (isDefined(value)) {
        fields.push({
          name: field.name,
          label: field.label,
          icon: field.icon,
          value,
          linkedRecord: null,
        });
      }

      continue;
    }

    const targetObjectMetadata = findObjectMetadata(
      objectMetadataItems,
      field.relation.targetObjectMetadata.nameSingular,
    );

    if (!isDefined(targetObjectMetadata)) {
      continue;
    }

    if (field.relation.type === 'ONE_TO_MANY') {
      // Lists of system records (timeline, attachments, targets) have no names to show
      if (targetObjectMetadata.isSystem) {
        continue;
      }

      const records = readConnectionNodes(rawValue).map((node) =>
        toRecordSummary(targetObjectMetadata, node),
      );

      if (records.length > 0) {
        relations.push({
          name: field.name,
          label: field.label,
          icon: field.icon,
          records,
        });
      }

      continue;
    }

    if (isObject(rawValue)) {
      const linkedRecord = toRecordSummary(
        targetObjectMetadata,
        rawValue as Record<string, unknown>,
      );

      fields.push({
        name: field.name,
        label: field.label,
        icon: field.icon,
        value: linkedRecord.label,
        // System records such as workspace members have no page to open
        linkedRecord: targetObjectMetadata.isSystem ? null : linkedRecord,
      });
    }
  }

  return {
    summary: toRecordSummary(objectMetadata, record),
    createdAt: isNonEmptyString(record.createdAt) ? record.createdAt : null,
    emails,
    phones,
    fields,
    relations,
  };
};
