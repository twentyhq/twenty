import { isNull, isString } from '@sniptt/guards';
import {
  FieldMetadataType,
  type ObjectRecord,
  RelationType,
} from 'twenty-shared/types';
import { isValidUuid } from 'twenty-shared/utils';

import { type CommonApiContext } from 'src/engine/core-modules/record-crud/services/common-api-context-builder.service';
import { getRecordDisplayName } from 'src/engine/core-modules/record-crud/utils/get-record-display-name.util';
import { computeMorphOrRelationFieldJoinColumnName } from 'src/engine/metadata-modules/field-metadata/utils/compute-morph-or-relation-field-join-column-name.util';
import { isMorphOrRelationFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-or-relation-flat-field-metadata.util';
import { getFlatFieldsFromFlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/utils/get-flat-fields-for-flat-object-metadata.util';

const MAX_LINKS_PER_RECORD = 6;

export const buildSlimRecordResults = ({
  records,
  inputs,
  context: { flatObjectMetadata, flatFieldMetadataMaps, selectedFields },
}: {
  records: ObjectRecord[];
  inputs: Record<string, unknown>[];
  context: Pick<
    CommonApiContext,
    'flatObjectMetadata' | 'flatFieldMetadataMaps' | 'selectedFields'
  >;
}) => {
  // Batch results need not follow input order. Inputs select columns, never values.
  const suppliedKeys = new Set(inputs.flatMap((input) => Object.keys(input)));
  const columns = getFlatFieldsFromFlatObjectMetadata(
    flatObjectMetadata,
    flatFieldMetadataMaps,
  )
    .filter(isMorphOrRelationFlatFieldMetadata)
    .filter(
      (field) =>
        field.isActive &&
        field.settings?.relationType === RelationType.MANY_TO_ONE,
    )
    .map((field) => {
      const name = computeMorphOrRelationFieldJoinColumnName(field);

      return {
        name,
        supplied: suppliedKeys.has(name) || suppliedKeys.has(field.name),
        isDirect: field.type === FieldMetadataType.RELATION,
      };
    })
    .filter(
      ({ name, supplied, isDirect }) =>
        selectedFields.fields[name] === true &&
        (supplied || (records.length === 1 && isDirect)),
    )
    .sort((left, right) => Number(right.supplied) - Number(left.supplied));

  return records.map((record) => {
    const savedLinks = Object.fromEntries(
      columns.slice(0, MAX_LINKS_PER_RECORD).map(({ name }) => {
        const value: unknown = record[name];

        return [
          name,
          isString(value) && isValidUuid(value)
            ? value
            : isNull(value)
              ? 'empty'
              : 'unverified',
        ];
      }),
    );

    return {
      id: record.id,
      displayName: getRecordDisplayName(
        record,
        flatObjectMetadata,
        flatFieldMetadataMaps,
      ),
      ...(columns.length > 0 && { savedLinks }),
      ...(columns.length > MAX_LINKS_PER_RECORD && {
        additionalLinksUnverified: true,
      }),
    };
  });
};
