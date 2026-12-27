import { nullifyEmptyAvatarDefaultValue } from 'src/engine/metadata-modules/flat-field-metadata/utils/nullify-empty-avatar-default-value.util';

const EMPTY_AVATAR_DEFAULT_VALUE = {
  iconName: null,
  iconColor: null,
  emoji: null,
  backgroundColor: null,
};

describe('nullifyEmptyAvatarDefaultValue', () => {
  it('should store the listed spelling of a default emoji sent without its variation selector', () => {
    expect(
      nullifyEmptyAvatarDefaultValue({ emoji: "'\u{1F44D}'", iconName: "''" }),
    ).toEqual({ ...EMPTY_AVATAR_DEFAULT_VALUE, emoji: "'\u{1F44D}\uFE0F'" });
  });

  it('should leave an unknown default emoji as sent', () => {
    expect(nullifyEmptyAvatarDefaultValue({ emoji: "'rocket'" })).toEqual({
      ...EMPTY_AVATAR_DEFAULT_VALUE,
      emoji: "'rocket'",
    });
  });
});
