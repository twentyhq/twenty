import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  listConnections: vi.fn(),
  consumeLinkedinProfileLookupOrThrow: vi.fn(),
  getUnipileUser: vi.fn(),
  listUnipileUserPosts: vi.fn(),
  addUnipilePostReaction: vi.fn(),
}));

vi.mock('twenty-sdk/define', () => ({
  defineLogicFunction: (config: unknown) => config,
}));

vi.mock('twenty-sdk/logic-function', () => ({
  jsonSchemaToInputSchema: (schema: unknown) => schema,
  listConnections: mocks.listConnections,
}));

vi.mock(
  'src/logic-functions/utils/consume-linkedin-profile-lookup-or-throw.util',
  () => ({
    consumeLinkedinProfileLookupOrThrow:
      mocks.consumeLinkedinProfileLookupOrThrow,
  }),
);

vi.mock('src/unipile/utils/get-unipile-user.util', () => ({
  getUnipileUser: mocks.getUnipileUser,
}));

vi.mock('src/unipile/utils/list-unipile-user-posts.util', () => ({
  listUnipileUserPosts: mocks.listUnipileUserPosts,
}));

vi.mock('src/unipile/utils/add-unipile-post-reaction.util', () => ({
  addUnipilePostReaction: mocks.addUnipilePostReaction,
}));

const { linkedinLikeLastPostActionHandler } =
  await import('src/logic-functions/linkedin-like-last-post-action');

const CONTEXT = { userWorkspaceId: 'ada-user-workspace-id' };

const INPUT = {
  recipientProfileUrl: 'https://www.linkedin.com/in/grace-hopper',
};

const GRACE_PROFILE = {
  id: 'ACoGRACE',
  display_name: 'Grace Hopper',
  specifics: {},
};

describe('linkedinLikeLastPostActionHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listConnections.mockResolvedValue([
      {
        id: 'connection-ada',
        name: 'Ada Lovelace',
        handle: 'https://www.linkedin.com/in/ada-lovelace',
        externalAccountId: 'acc_ada',
        scope: 'USER',
        userWorkspaceId: 'ada-user-workspace-id',
      },
    ]);
    mocks.getUnipileUser.mockResolvedValue(GRACE_PROFILE);
  });

  const buildPost = ({
    id,
    overrides = {},
  }: {
    id: string;
    overrides?: Record<string, unknown>;
  }) => ({
    id,
    share_url: `https://www.linkedin.com/posts/${id}`,
    created_at: '2026-12-01T10:00:00.000Z',
    user_reacted: false,
    permissions: { can_react: true },
    ...overrides,
  });

  it('likes the latest post the sender can react to', async () => {
    mocks.listUnipileUserPosts.mockResolvedValue([
      buildPost({
        id: 'post-1',
        overrides: { permissions: { can_react: false } },
      }),
      buildPost({ id: 'post-2' }),
    ]);

    const result = await linkedinLikeLastPostActionHandler(
      { ...INPUT, reaction: 'linkedin_celebrate' },
      CONTEXT,
    );

    expect(result).toEqual({
      success: true,
      liked: true,
      postUrl: 'https://www.linkedin.com/posts/post-2',
    });
    expect(mocks.listUnipileUserPosts).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ accountId: 'acc_ada', userId: 'ACoGRACE' }),
    );
    expect(mocks.addUnipilePostReaction).toHaveBeenCalledExactlyOnceWith({
      accountId: 'acc_ada',
      postId: 'post-2',
      reaction: 'linkedin_celebrate',
    });
  });

  it('falls back to a like for an unknown reaction', async () => {
    mocks.listUnipileUserPosts.mockResolvedValue([buildPost({ id: 'post-1' })]);

    await linkedinLikeLastPostActionHandler(
      { ...INPUT, reaction: 'thumbs_down' },
      CONTEXT,
    );

    expect(mocks.addUnipilePostReaction).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ reaction: 'linkedin_like' }),
    );
  });

  it('does not react twice to the same post', async () => {
    mocks.listUnipileUserPosts.mockResolvedValue([
      buildPost({ id: 'post-1', overrides: { user_reacted: 'linkedin_like' } }),
    ]);

    const result = await linkedinLikeLastPostActionHandler(INPUT, CONTEXT);

    expect(result).toEqual({
      success: true,
      liked: false,
      postUrl: 'https://www.linkedin.com/posts/post-1',
    });
    expect(mocks.addUnipilePostReaction).not.toHaveBeenCalled();
  });

  it('does nothing when the person has no post', async () => {
    mocks.listUnipileUserPosts.mockResolvedValue([]);

    const result = await linkedinLikeLastPostActionHandler(INPUT, CONTEXT);

    expect(result).toEqual({ success: true, liked: false, postUrl: undefined });
    expect(mocks.addUnipilePostReaction).not.toHaveBeenCalled();
  });
});
