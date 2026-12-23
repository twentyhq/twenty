import { transformAvatarField } from 'src/engine/api/common/common-args-processors/data-arg-processor/transformer-utils/transform-avatar-field.util';

const FILE = {
  fileId: '20202020-0b5c-4178-bed7-5d7e3b2d2a01',
  label: 'picture.png',
};

describe('transformAvatarField', () => {
  it('should return null when value is null', () => {
    expect(transformAvatarField(null)).toBeNull();
  });

  it('should clear the emoji and the image when an icon is written', () => {
    expect(
      transformAvatarField({ iconName: 'IconBug', iconColor: 'blue' }),
    ).toEqual({
      iconName: 'IconBug',
      iconColor: 'blue',
      emoji: null,
      files: [],
    });
  });

  it('should clear the icon and the image when an emoji is written', () => {
    expect(transformAvatarField({ emoji: '🚀' })).toEqual({
      iconName: null,
      emoji: '🚀',
      files: [],
    });
  });

  it('should clear the icon and the emoji when an image is written', () => {
    expect(transformAvatarField({ files: [FILE] })).toEqual({
      iconName: null,
      emoji: null,
      files: [FILE],
    });
  });

  it('should leave the kinds untouched when only colors are written', () => {
    expect(
      transformAvatarField({ iconColor: 'blue', backgroundColor: '' }),
    ).toEqual({ iconColor: 'blue', backgroundColor: null });
  });

  it('should not clear the other kinds when a kind is emptied', () => {
    expect(transformAvatarField({ iconName: '' })).toEqual({ iconName: null });
  });

  it('should turn a null image into an empty list so its file is removed', () => {
    expect(transformAvatarField({ files: null })).toEqual({ files: [] });
  });
});
