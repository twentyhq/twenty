import { fromInboxAttentionPreferencesToDTO } from 'src/engine/metadata-modules/ai/ai-chat/utils/from-inbox-attention-preferences-to-dto.util';

describe('fromInboxAttentionPreferencesToDTO', () => {
  it('lists member preferences in push order with null for defaults', () => {
    expect(
      fromInboxAttentionPreferencesToDTO({
        member: {
          FOLLOWED: { badge: 'NONE' },
          DIRECT_MESSAGE: { push: false },
          ASSIGNED_INPUT: { badge: 'GRAY', push: true },
        },
      }),
    ).toEqual({
      member: [
        { key: 'DIRECT_MESSAGE', badge: null, push: false },
        { key: 'ASSIGNED_INPUT', badge: 'GRAY', push: true },
        { key: 'FOLLOWED', badge: 'NONE', push: null },
      ],
    });
  });

  it('returns an empty list when nothing is stored', () => {
    expect(fromInboxAttentionPreferencesToDTO({})).toEqual({ member: [] });
  });
});
