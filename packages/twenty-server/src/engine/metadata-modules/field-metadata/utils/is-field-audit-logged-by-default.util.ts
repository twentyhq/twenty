import {
  type FieldMetadataFormula,
  type FieldMetadataType,
} from 'twenty-shared/types';
import { isFormulaFieldMetadata } from 'twenty-shared/utils';

import { isAuditLoggableFieldType } from 'src/engine/metadata-modules/field-metadata/utils/is-audit-loggable-field-type.util';

// A formula only changes because a field it reads did, and the timeline already shows that change
export const isFieldAuditLoggedByDefault = ({
  type,
  formula,
}: {
  type: FieldMetadataType;
  formula?: Partial<Pick<FieldMetadataFormula, 'expression' | 'tree'>> | null;
}): boolean =>
  isAuditLoggableFieldType(type) && !isFormulaFieldMetadata({ formula });
