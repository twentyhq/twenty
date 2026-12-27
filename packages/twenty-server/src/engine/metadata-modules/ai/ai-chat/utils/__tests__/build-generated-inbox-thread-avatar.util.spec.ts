import { buildGeneratedInboxThreadAvatar } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-generated-inbox-thread-avatar.util';

describe('buildGeneratedInboxThreadAvatar', () => {
  it('builds an emoji avatar with the same icon and background colour', () => {
    expect(
      buildGeneratedInboxThreadAvatar({ glyph: '🚀', color: 'blue' }),
    ).toEqual({
      iconName: null,
      emoji: '🚀',
      files: null,
      iconColor: 'blue',
      backgroundColor: 'blue',
    });
  });

  it('stores an emoji written without its variation selector as the listed emoji', () => {
    expect(
      buildGeneratedInboxThreadAvatar({ glyph: '\u2764', color: 'red' }),
    ).toMatchObject({ emoji: '\u2764\uFE0F', iconName: null });
  });

  it.each(['IconMessageCircle', 'message-circle', 'icon-message-circle'])(
    'builds an icon avatar from the icon name written as %s',
    (glyph) => {
      expect(buildGeneratedInboxThreadAvatar({ glyph, color: 'Jade' })).toEqual(
        {
          iconName: 'IconMessageCircle',
          emoji: null,
          files: null,
          iconColor: 'jade',
          backgroundColor: 'jade',
        },
      );
    },
  );

  it.each([
    ['an unknown icon name', { glyph: 'IconDoesNotExist', color: 'blue' }],
    ['an unknown colour', { glyph: '🚀', color: 'magenta' }],
  ])('builds no avatar from %s', (_label, generatedAvatar) => {
    expect(buildGeneratedInboxThreadAvatar(generatedAvatar)).toBeNull();
  });
});
