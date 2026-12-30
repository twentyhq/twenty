import { transformIconField } from 'src/engine/api/common/common-args-processors/data-arg-processor/transformer-utils/transform-icon-field.util';

const FILE = {
  fileId: '20202020-0b5c-4178-bed7-5d7e3b2d2a01',
  label: 'picture.png',
};

describe('transformIconField', () => {
  it('should leave out what is not sent, so an update keeps it', () => {
    expect(transformIconField({ iconColor: 'blue' })).toEqual({
      iconColor: 'blue',
    });
  });

  it('should clear the two other kinds when one is written', () => {
    expect(
      transformIconField({ iconName: 'IconBug', iconColor: 'blue' }),
    ).toEqual({
      iconName: 'IconBug',
      iconColor: 'blue',
      emoji: null,
      files: [],
    });
    expect(transformIconField({ files: [FILE] })).toEqual({
      iconName: null,
      emoji: null,
      files: [FILE],
    });
  });

  it('should turn a null value into a cleared one with an empty image list so its file is removed', () => {
    expect(transformIconField(null)).toEqual({
      iconName: null,
      iconColor: null,
      emoji: null,
      backgroundColor: null,
      files: [],
    });
  });
});
