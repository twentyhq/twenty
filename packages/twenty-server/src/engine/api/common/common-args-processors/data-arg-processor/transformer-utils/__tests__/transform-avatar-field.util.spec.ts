import { transformAvatarField } from 'src/engine/api/common/common-args-processors/data-arg-processor/transformer-utils/transform-avatar-field.util';

const FILE = {
  fileId: '20202020-0b5c-4178-bed7-5d7e3b2d2a01',
  label: 'picture.png',
};

describe('transformAvatarField', () => {
  it('should clear what is left out, so the value is written whole', () => {
    expect(
      transformAvatarField({ iconName: 'IconBug', iconColor: 'blue' }),
    ).toEqual({
      iconName: 'IconBug',
      iconColor: 'blue',
      emoji: null,
      backgroundColor: null,
      files: [],
    });
  });

  it('should keep the image', () => {
    expect(transformAvatarField({ files: [FILE] }).files).toEqual([FILE]);
  });

  it('should turn a null value into an empty image list so its file is removed', () => {
    expect(transformAvatarField(null)).toEqual({
      iconName: null,
      iconColor: null,
      emoji: null,
      backgroundColor: null,
      files: [],
    });
  });
});
