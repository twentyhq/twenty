import { FieldMetadataType } from 'twenty-shared/types';

import { type WorkspaceColumnShape } from 'src/engine/twenty-orm/table-shape/types/workspace-table-shape.type';
import { mergeIconFieldValuesWithStoredRecord } from 'src/engine/twenty-orm/utils/merge-icon-field-values-with-stored-record.util';

const buildColumnShape = ({
  fieldName,
  fieldMetadataType,
}: {
  fieldName: string;
  fieldMetadataType: FieldMetadataType;
}): WorkspaceColumnShape => ({
  columnName: fieldName,
  fieldMetadataId: `field-${fieldName}`,
  fieldName,
  fieldMetadataType,
});

const columnShapeByColumnName = {
  emblem: buildColumnShape({
    fieldName: 'emblem',
    fieldMetadataType: FieldMetadataType.ICON,
  }),
  payload: buildColumnShape({
    fieldName: 'payload',
    fieldMetadataType: FieldMetadataType.RAW_JSON,
  }),
};

const STORED_EMBLEM = {
  iconName: 'IconBug',
  iconColor: 'red',
  emoji: null,
  backgroundColor: 'blue',
  files: null,
};

describe('mergeIconFieldValuesWithStoredRecord', () => {
  it('should keep the stored properties an update does not send', () => {
    expect(
      mergeIconFieldValuesWithStoredRecord({
        data: { emblem: { iconColor: 'green', emoji: undefined } },
        storedRecord: { emblem: STORED_EMBLEM },
        columnShapeByColumnName,
      }),
    ).toEqual({ emblem: { ...STORED_EMBLEM, iconColor: 'green' } });
  });

  it('should leave a null icon value and other field types as written', () => {
    const data = { emblem: null, payload: { iconColor: 'green' } };

    expect(
      mergeIconFieldValuesWithStoredRecord({
        data,
        storedRecord: { emblem: STORED_EMBLEM, payload: { size: 1 } },
        columnShapeByColumnName,
      }),
    ).toEqual(data);
  });
});
