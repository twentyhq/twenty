import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { FieldMetadataType } from 'twenty-shared/types';
import { IsNull } from 'typeorm';

import { buildInboxThreadWithoutAvatarWhere } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-thread-without-avatar-where.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';

const AVATAR_FIELD_UNIVERSAL_IDENTIFIER =
  STANDARD_OBJECTS.inboxThread.fields.avatar.universalIdentifier;

const buildWhereForAvatarFieldOfType = (
  type: FieldMetadataType.AVATAR | FieldMetadataType.ICON,
) =>
  buildInboxThreadWithoutAvatarWhere({
    flatFieldMetadataMaps: {
      byUniversalIdentifier: {
        [AVATAR_FIELD_UNIVERSAL_IDENTIFIER]: getFlatFieldMetadataMock({
          universalIdentifier: AVATAR_FIELD_UNIVERSAL_IDENTIFIER,
          objectMetadataId: '20202020-0000-4000-8000-000000000001',
          type,
        }),
      },
    },
  });

describe('buildInboxThreadWithoutAvatarWhere', () => {
  it('filters on the glyph columns of an Avatar field, leaving the colors out', () => {
    expect(buildWhereForAvatarFieldOfType(FieldMetadataType.AVATAR)).toEqual({
      avatar: { iconName: IsNull(), emoji: IsNull(), files: IsNull() },
    });
  });

  it('filters on the whole value of an Icon field', () => {
    expect(buildWhereForAvatarFieldOfType(FieldMetadataType.ICON)).toEqual({
      avatar: IsNull(),
    });
  });
});
