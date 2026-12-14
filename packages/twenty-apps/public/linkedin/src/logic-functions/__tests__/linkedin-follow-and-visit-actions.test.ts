import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as LogicFunctionRuntime from 'twenty-sdk/logic-function';

const mocks = vi.hoisted(() => ({
  kvGet: vi.fn(),
  kvSet: vi.fn(),
  listConnections: vi.fn(),
  consumeLinkedinProfileLookupOrThrow: vi.fn(),
  getUserProfile: vi.fn(),
  followUser: vi.fn(),
  listUserFollowing: vi.fn(),
  visitUserProfile: vi.fn(),
  getClassicCompanyProfile: vi.fn(),
}));

vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<typeof LogicFunctionRuntime>()),
  kv: { get: mocks.kvGet, set: mocks.kvSet },
  listConnections: mocks.listConnections,
}));

vi.mock('@unipile/sdk', () => ({
  UnipileUsers: class {
    getUserProfile = mocks.getUserProfile;
    followUser = mocks.followUser;
    listUserFollowing = mocks.listUserFollowing;
    visitUserProfile = mocks.visitUserProfile;
  },
  UnipileLinkedIn: class {
    getClassicCompanyProfile = mocks.getClassicCompanyProfile;
  },
}));

vi.mock('src/unipile/utils/get-unipile-request-options.util', () => ({
  getUnipileRequestOptions: () => ({ auth: 'key', throwOnError: true }),
}));

vi.mock(
  'src/logic-functions/utils/consume-linkedin-profile-lookup-or-throw.util',
  () => ({
    consumeLinkedinProfileLookupOrThrow:
      mocks.consumeLinkedinProfileLookupOrThrow,
  }),
);

const { linkedinFollowPersonActionHandler, default: followPersonAction } =
  await import('src/logic-functions/linkedin-follow-person-action');
const { linkedinFollowCompanyActionHandler, default: followCompanyAction } =
  await import('src/logic-functions/linkedin-follow-company-action');
const { linkedinVisitProfileActionHandler, default: visitProfileAction } =
  await import('src/logic-functions/linkedin-visit-profile-action');

const CONTEXT = { userWorkspaceId: 'ada-member' };
const CONNECTED_ACCOUNT_ID = 'connection-ada';
const UNIPILE_OPTIONS = { auth: 'key', throwOnError: true };

beforeEach(() => {
  vi.resetAllMocks();
  mocks.listConnections.mockResolvedValue([
    {
      id: CONNECTED_ACCOUNT_ID,
      externalAccountId: 'acc_ada',
      scope: 'USER',
      userWorkspaceId: CONTEXT.userWorkspaceId,
    },
  ]);
  mocks.getUserProfile.mockResolvedValue({
    data: { id: 'ACoGRACE', specifics: { notify_visit_token: 'visit-token' } },
  });
  mocks.followUser.mockResolvedValue({ data: { object: 'UserFollowed' } });
  mocks.visitUserProfile.mockResolvedValue({
    data: { object: 'ProfileVisited' },
  });
  mocks.getClassicCompanyProfile.mockResolvedValue({
    data: { id: '1234', name: 'Twenty', is_following: false },
  });
});

describe('LinkedIn follow person action', () => {
  const INPUT = {
    connectedAccountId: CONNECTED_ACCOUNT_ID,
    recipientProfileUrl: 'https://www.linkedin.com/in/grace-hopper/',
  };

  it('follows the profile', async () => {
    expect(await linkedinFollowPersonActionHandler(INPUT, CONTEXT)).toEqual({
      status: 'followed',
    });
    expect(mocks.followUser).toHaveBeenCalledExactlyOnceWith({
      ...UNIPILE_OPTIONS,
      path: { account_id: 'acc_ada', user_id: 'ACoGRACE' },
    });
  });

  it('reports a follow request on a private profile', async () => {
    mocks.followUser.mockResolvedValue({
      data: { object: 'RelationRequest', type: 'sent', id: 'request-1' },
    });

    expect(await linkedinFollowPersonActionHandler(INPUT, CONTEXT)).toEqual({
      status: 'requested',
    });
  });

  it('rejects a company URL', async () => {
    await expect(
      linkedinFollowPersonActionHandler(
        {
          ...INPUT,
          recipientProfileUrl: 'https://www.linkedin.com/company/twentyhq',
        },
        CONTEXT,
      ),
    ).rejects.toThrow('is not a LinkedIn profile URL.');
    expect(mocks.followUser).not.toHaveBeenCalled();
  });

  it('succeeds on a re-run when the profile is already followed', async () => {
    mocks.followUser.mockRejectedValue({ status: 422, title: 'Unprocessable' });
    mocks.listUserFollowing
      .mockResolvedValueOnce({
        data: { data: [{ id: 'ACoADA' }], next_cursor: 'page-2' },
      })
      .mockResolvedValueOnce({ data: { data: [{ id: 'ACoGRACE' }] } });

    expect(await linkedinFollowPersonActionHandler(INPUT, CONTEXT)).toEqual({
      status: 'alreadyFollowing',
    });
    expect(mocks.listUserFollowing).toHaveBeenLastCalledWith({
      ...UNIPILE_OPTIONS,
      path: { account_id: 'acc_ada', user_id: 'me' },
      query: { cursor: 'page-2', limit: 100 },
    });
  });

  it('keeps the follow error when the profile is not followed', async () => {
    mocks.followUser.mockRejectedValue({ status: 422, title: 'Unprocessable' });
    mocks.listUserFollowing.mockResolvedValue({
      data: { data: [{ id: 'ACoADA' }] },
    });

    await expect(
      linkedinFollowPersonActionHandler(INPUT, CONTEXT),
    ).rejects.toThrow('Unipile follow user failed (422): Unprocessable');
  });

  it('fails on a failed follow without retrying it', async () => {
    mocks.followUser.mockRejectedValue({
      status: 429,
      title: 'Too many requests',
    });

    await expect(
      linkedinFollowPersonActionHandler(INPUT, CONTEXT),
    ).rejects.toThrow('Unipile follow user failed (429): Too many requests');
    expect(mocks.followUser).toHaveBeenCalledOnce();
    expect(mocks.listUserFollowing).not.toHaveBeenCalled();
  });
});

describe('LinkedIn visit profile action', () => {
  const INPUT = {
    connectedAccountId: CONNECTED_ACCOUNT_ID,
    recipientProfileUrl: 'grace-hopper',
  };

  it('looks the profile up and reports the visit with its token', async () => {
    expect(await linkedinVisitProfileActionHandler(INPUT, CONTEXT)).toEqual({
      visited: true,
    });
    expect(mocks.getUserProfile).toHaveBeenCalledExactlyOnceWith({
      ...UNIPILE_OPTIONS,
      path: { account_id: 'acc_ada', user_id: 'grace-hopper' },
    });
    expect(mocks.visitUserProfile).toHaveBeenCalledExactlyOnceWith({
      ...UNIPILE_OPTIONS,
      path: { account_id: 'acc_ada' },
      query: { token: 'visit-token' },
    });
  });

  it('looks the profile up again even when its provider id is cached', async () => {
    mocks.kvGet.mockResolvedValue('ACoGRACE');

    await linkedinVisitProfileActionHandler(INPUT, CONTEXT);

    expect(mocks.consumeLinkedinProfileLookupOrThrow).toHaveBeenCalledOnce();
    expect(mocks.getUserProfile).toHaveBeenCalledOnce();
  });

  it('fails when LinkedIn returns no visit token', async () => {
    mocks.getUserProfile.mockResolvedValue({ data: { id: 'ACoGRACE' } });

    await expect(
      linkedinVisitProfileActionHandler(INPUT, CONTEXT),
    ).rejects.toThrow(
      'LinkedIn does not allow reporting a visit to this profile.',
    );
    expect(mocks.visitUserProfile).not.toHaveBeenCalled();
  });

  it('does not visit after the profile lookup budget is exhausted', async () => {
    mocks.consumeLinkedinProfileLookupOrThrow.mockRejectedValue(
      new Error('Daily limit reached'),
    );

    await expect(
      linkedinVisitProfileActionHandler(INPUT, CONTEXT),
    ).rejects.toThrow('Daily limit reached');
    expect(mocks.getUserProfile).not.toHaveBeenCalled();
  });
});

describe('LinkedIn follow company action', () => {
  const INPUT = {
    connectedAccountId: CONNECTED_ACCOUNT_ID,
    companyProfileUrl: 'https://www.linkedin.com/company/twentyhq/about/',
  };

  it('follows the company by its LinkedIn id', async () => {
    expect(await linkedinFollowCompanyActionHandler(INPUT, CONTEXT)).toEqual({
      status: 'followed',
    });
    expect(mocks.getClassicCompanyProfile).toHaveBeenCalledExactlyOnceWith({
      ...UNIPILE_OPTIONS,
      path: { account_id: 'acc_ada', company_id: 'twentyhq' },
    });
    expect(mocks.followUser).toHaveBeenCalledExactlyOnceWith({
      ...UNIPILE_OPTIONS,
      path: { account_id: 'acc_ada', user_id: '1234' },
    });
  });

  it('succeeds without following a company already followed', async () => {
    mocks.getClassicCompanyProfile.mockResolvedValue({
      data: { id: '1234', name: 'Twenty', is_following: true },
    });

    expect(
      await linkedinFollowCompanyActionHandler(
        { ...INPUT, companyProfileUrl: 'twentyhq' },
        CONTEXT,
      ),
    ).toEqual({ status: 'alreadyFollowing' });
    expect(mocks.followUser).not.toHaveBeenCalled();
  });

  it.each([undefined, '', 'https://www.linkedin.com/in/grace-hopper'])(
    'rejects an invalid company (%j)',
    async (companyProfileUrl) => {
      await expect(
        linkedinFollowCompanyActionHandler(
          { ...INPUT, companyProfileUrl },
          CONTEXT,
        ),
      ).rejects.toThrow('is not a LinkedIn company URL.');
      expect(mocks.getClassicCompanyProfile).not.toHaveBeenCalled();
    },
  );
});

describe.each([
  ['follow person', followPersonAction],
  ['follow company', followCompanyAction],
  ['visit profile', visitProfileAction],
])('LinkedIn %s definition', (_name, definition) => {
  it('passes SDK validation', () => {
    expect(definition.success).toBe(true);
  });
});
