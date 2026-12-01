import { isNonEmptyString } from '@sniptt/guards';

import { FieldMetadataType } from 'twenty-shared/types';
import { type ObjectMetadata } from '../../types/ObjectMetadata';
import {
  type RecordDetails,
  type RecordFieldValue,
  type RecordRelationList,
} from '../../types/RecordDetails';
import { isDefined, isPlainObject } from 'twenty-shared/utils';
import { findObjectMetadata } from './findObjectMetadata';
import { readEmails } from './readEmails';
import { formatRecordFieldValue } from './formatRecordFieldValue';
import { isDisplayedField } from './isDisplayedField';
import { toRecordSummary } from './toRecordSummary';

const readPhone = (value: unknown): string | null => {
  if (!isPlainObject(value)) {
    return null;
  }

  const { primaryPhoneNumber, primaryPhoneCallingCode } = value;

  if (!isNonEmptyString(primaryPhoneNumber)) {
    return null;
  }

  return isNonEmptyString(primaryPhoneCallingCode)
    ? `${primaryPhoneCallingCode} ${primaryPhoneNumber}`
    : primaryPhoneNumber;
};

// The server caps each related list, so the badge shows the count it reports
const readTotalCount = (value: unknown): number | null =>
  isPlainObject(value) && typeof value.totalCount === 'number'
    ? value.totalCount
    : null;

const readConnectionNodes = (value: unknown): Record<string, unknown>[] => {
  if (
    !isPlainObject(value) ||
    !('edges' in value) ||
    !Array.isArray(value.edges)
  ) {
    return [];
  }

  return value.edges
    .map((edge: unknown) =>
      isPlainObject(edge) && isPlainObject(edge.node) ? edge.node : null,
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

    if (field.type === FieldMetadataType.EMAILS) {
      emails.push(...readEmails(rawValue));
    }

    if (field.type === FieldMetadataType.PHONES) {
      const phone = readPhone(rawValue);

      if (isDefined(phone)) {
        phones.push(phone);
      }
    }

    if (!isDefined(field.relation)) {
      const value = formatRecordFieldValue({ field, rawValue });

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

    const targetObjectMetadata = findObjectMetadata({
      objectMetadataItems,
      objectName: field.relation.targetObjectMetadata.nameSingular,
    });

    if (!isDefined(targetObjectMetadata)) {
      continue;
    }

    if (field.relation.type === 'ONE_TO_MANY') {
      // Lists of system records (timeline, attachments, targets) have no names to show
      if (targetObjectMetadata.isSystem) {
        continue;
      }

      const records = readConnectionNodes(rawValue).map((node) =>
        toRecordSummary({ objectMetadata: targetObjectMetadata, record: node }),
      );

      if (records.length > 0) {
        relations.push({
          name: field.name,
          label: field.label,
          icon: field.icon,
          records,
          totalCount: readTotalCount(rawValue) ?? records.length,
        });
      }

      continue;
    }

    if (isPlainObject(rawValue)) {
      const linkedRecord = toRecordSummary({
        objectMetadata: targetObjectMetadata,
        record: rawValue,
      });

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
    summary: toRecordSummary({ objectMetadata, record }),
    createdAt: isNonEmptyString(record.createdAt) ? record.createdAt : null,
    emails,
    phones,
    fields,
    relations,
  };
};
