import { FieldMetadataType } from 'twenty-shared/types';
import { isPlainObject } from 'twenty-shared/utils';

import { type WorkspaceColumnShape } from 'src/engine/twenty-orm/table-shape/types/workspace-table-shape.type';

export const getWrittenIconFieldNames = ({
  data,
  columnShapeByColumnName,
}: {
  data: Record<string, unknown>;
  columnShapeByColumnName: Record<string, WorkspaceColumnShape>;
}): string[] =>
  Object.keys(data).filter(
    (fieldName) =>
      columnShapeByColumnName[fieldName]?.fieldMetadataType ===
        FieldMetadataType.ICON && isPlainObject(data[fieldName]),
  );
