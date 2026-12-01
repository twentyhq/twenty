import { isDefined } from 'twenty-shared/utils';
import { FieldMetadataType } from 'twenty-shared/types';
import { COMPOSITE_FIELD_SELECTIONS } from '../../constants/COMPOSITE_FIELD_SELECTIONS';
import { GRAPHQL_NAME_PATTERN } from '../../constants/GRAPHQL_NAME_PATTERN';
import { SCALAR_FIELD_TYPES } from '../../constants/SCALAR_FIELD_TYPES';
import { type FieldMetadata } from '../../types/ObjectMetadata';

// Field types the record page can read and show; others (files, rich text, JSON) stay in Twenty
export const isDisplayedField = (field: FieldMetadata): boolean =>
  field.isActive &&
  !field.isSystem &&
  GRAPHQL_NAME_PATTERN.test(field.name) &&
  (SCALAR_FIELD_TYPES.has(field.type) ||
    isDefined(COMPOSITE_FIELD_SELECTIONS[field.type]) ||
    (field.type === FieldMetadataType.RELATION && isDefined(field.relation)));
