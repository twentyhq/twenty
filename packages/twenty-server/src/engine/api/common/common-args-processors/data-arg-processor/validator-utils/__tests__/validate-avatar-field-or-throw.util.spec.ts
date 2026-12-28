import { validateAvatarFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-avatar-field-or-throw.util';
import { CommonQueryRunnerException } from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';

const FILE = {
  fileId: '20202020-0b5c-4178-bed7-5d7e3b2d2a01',
  label: 'picture.png',
};
const OTHER_FILE = {
  fileId: '20202020-0b5c-4178-bed7-5d7e3b2d2a02',
  label: 'other.png',
};

const validate = (value: unknown) =>
  validateAvatarFieldOrThrow({
    value,
    fieldName: 'testField',
  });

describe('validateAvatarFieldOrThrow', () => {
  it.each([
    { iconName: 'IconBug', iconColor: 'blue', backgroundColor: 'turquoise' },
    { emoji: '🚀', backgroundColor: 'red' },
    { files: [FILE] },
    { iconName: 'IconBug', emoji: '', files: [] },
    { iconColor: null, backgroundColor: '' },
  ])('should accept %j', (avatarValue) => {
    expect(validate(avatarValue)).toEqual(avatarValue);
  });

  it.each([
    { iconName: 'IconBug', emoji: '🚀' },
    { iconName: 'IconBug', files: [FILE] },
    { emoji: '🚀', files: [FILE] },
  ])('should throw when two kinds are set together: %j', (avatarValue) => {
    expect(() => validate(avatarValue)).toThrow(
      'holds only one of an icon, an emoji or an image',
    );
  });

  it.each(['iconColor', 'backgroundColor'])(
    'should throw when %s is outside the palette',
    (subFieldName) => {
      expect(() => validate({ [subFieldName]: '#ff0000' })).toThrow(
        CommonQueryRunnerException,
      );
    },
  );

  it.each([
    { iconName: 'IconDoesNotExist' },
    { emoji: 'rocket' },
    { emoji: ':rocket:' },
    { emoji: '🚀🚀' },
  ])('should throw on an unknown icon or emoji: %j', (avatarValue) => {
    expect(() => validate(avatarValue)).toThrow(/Unknown (icon|emoji)/);
  });

  it('should accept a skin tone variant and a joined sequence', () => {
    expect(validate({ emoji: '👍🏽' })).toEqual({ emoji: '👍🏽' });
    expect(validate({ emoji: '👨‍👩‍👧‍👦' })).toEqual({ emoji: '👨‍👩‍👧‍👦' });
  });

  it.each([
    ['\u{1F44D}', '\u{1F44D}\uFE0F'],
    ['\u2705', '\u2705\uFE0F'],
    ['\u2728', '\u2728\uFE0F'],
    ['\u2764', '\u2764\uFE0F'],
    ['\u{1F680}\uFE0F', '\u{1F680}'],
  ])(
    'should store the listed spelling of an emoji whatever its variation selectors: %j',
    (emoji, listedEmoji) => {
      expect(validate({ emoji })).toEqual({ emoji: listedEmoji });
    },
  );

  it('should throw when more than one image is set', () => {
    expect(() => validate({ files: [FILE, OTHER_FILE] })).toThrow(
      'Max number of files is 1',
    );
  });

  it('should throw on an unknown subfield', () => {
    expect(() => validate({ name: 'IconBug' })).toThrow(
      CommonQueryRunnerException,
    );
  });
});
