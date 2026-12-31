import { ObjectOpenRecordIn } from 'twenty-shared/types';

import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { sanitizeRawUpdateObjectInput } from 'src/engine/metadata-modules/flat-object-metadata/utils/sanitize-raw-update-object-input';

const WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER =
  '11111111-1111-4111-8111-111111111111';
const OBJECT_ID = '22222222-2222-4222-8222-222222222222';

describe('sanitizeRawUpdateObjectInput', () => {
  it('should store split view when the update asks for the side panel', () => {
    const { updatedEditableObjectProperties } = sanitizeRawUpdateObjectInput({
      rawUpdateObjectInput: {
        id: OBJECT_ID,
        update: { openRecordIn: ObjectOpenRecordIn.SIDE_PANEL },
      },
      existingFlatObjectMetadata: getFlatObjectMetadataMock({
        id: OBJECT_ID,
        universalIdentifier: OBJECT_ID,
        applicationUniversalIdentifier:
          WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
      }),
      workspaceCustomApplicationUniversalIdentifier:
        WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
    });

    expect(updatedEditableObjectProperties).toEqual({
      openRecordIn: ObjectOpenRecordIn.SPLIT_VIEW,
    });
  });
});
