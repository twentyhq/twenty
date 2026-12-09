import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as LogicFunctionRuntime from 'twenty-sdk/logic-function';

const mocks = vi.hoisted(() => ({
  kvGet: vi.fn(),
  kvSet: vi.fn(),
  listConnections: vi.fn(),
  consumeLinkedinProfileLookupOrThrow: vi.fn(),
  getUserProfile: vi.fn(),
  unfollowUser: vi.fn(),
  deleteRelation: vi.fn(),
  cancelRelationRequest: vi.fn(),
  getPostsList: vi.fn(),
  listUserFollowing: vi.fn(),
  getClassicCompanyProfile: vi.fn(),
  endorseClassicMemberSkill: vi.fn(),
  performClassicPeopleSearch: vi.fn(),
  performClassicCompaniesSearch: vi.fn(),
  saveSalesLeadToList: vi.fn(),
  saveSalesAccountToList: vi.fn(),
  getSalesLeadLists: vi.fn(),
  getSalesAccountLists: vi.fn(),
  addPostReaction: vi.fn(),
  addPostComment: vi.fn(),
  startChat: vi.fn(),
}));

vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<typeof LogicFunctionRuntime>()),
  kv: { get: mocks.kvGet, set: mocks.kvSet },
  listConnections: mocks.listConnections,
}));

vi.mock('@unipile/sdk', () => ({
  UnipileUsers: class {
    getUserProfile = mocks.getUserProfile;
    unfollowUser = mocks.unfollowUser;
    deleteRelation = mocks.deleteRelation;
    cancelRelationRequest = mocks.cancelRelationRequest;
    getPostsList = mocks.getPostsList;
    listUserFollowing = mocks.listUserFollowing;
  },
  UnipileLinkedIn: class {
    getClassicCompanyProfile = mocks.getClassicCompanyProfile;
    endorseClassicMemberSkill = mocks.endorseClassicMemberSkill;
    performClassicPeopleSearch = mocks.performClassicPeopleSearch;
    performClassicCompaniesSearch = mocks.performClassicCompaniesSearch;
    saveSalesLeadToList = mocks.saveSalesLeadToList;
    saveSalesAccountToList = mocks.saveSalesAccountToList;
    getSalesLeadLists = mocks.getSalesLeadLists;
    getSalesAccountLists = mocks.getSalesAccountLists;
  },
  UnipilePosts: class {
    addPostReaction = mocks.addPostReaction;
    addPostComment = mocks.addPostComment;
  },
  UnipileMessaging: class {
    startChat = mocks.startChat;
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

const enrichPerson =
  await import('src/logic-functions/linkedin-enrich-person-action');
const enrichCompany =
  await import('src/logic-functions/linkedin-enrich-company-action');
const unfollowPerson =
  await import('src/logic-functions/linkedin-unfollow-person-action');
const removeConnection =
  await import('src/logic-functions/linkedin-remove-connection-action');
const withdrawConnectionRequest =
  await import('src/logic-functions/linkedin-withdraw-connection-request-action');
const endorseSkill =
  await import('src/logic-functions/linkedin-endorse-skill-action');
const reactToLatestPost =
  await import('src/logic-functions/linkedin-react-to-latest-post-action');
const commentOnLatestPost =
  await import('src/logic-functions/linkedin-comment-on-latest-post-action');
const sendInmail =
  await import('src/logic-functions/linkedin-send-inmail-action');
const searchPeople =
  await import('src/logic-functions/linkedin-search-people-action');
const searchCompanies =
  await import('src/logic-functions/linkedin-search-companies-action');
const saveSalesNavigatorLead =
  await import('src/logic-functions/linkedin-save-sales-navigator-lead-action');
const saveSalesNavigatorAccount =
  await import('src/logic-functions/linkedin-save-sales-navigator-account-action');
const listSalesNavigatorLeadListOptions =
  await import('src/logic-functions/linkedin-list-sales-navigator-lead-list-options');

const CONTEXT = { userWorkspaceId: 'ada-member' };
const UNIPILE_OPTIONS = { auth: 'key', throwOnError: true };
const PERSON_INPUT = {
  connectedAccountId: 'connection-ada',
  recipientProfileUrl: 'https://www.linkedin.com/in/grace-hopper',
};
const COMPANY_INPUT = {
  connectedAccountId: 'connection-ada',
  companyProfileUrl: 'https://www.linkedin.com/company/twentyhq',
};
const POST = {
  id: 'post-1',
  share_url: 'https://www.linkedin.com/posts/post-1',
  user_reacted: false,
  permissions: { can_post_comments: true },
};

const mockProfile = (specifics: Record<string, unknown>, profile = {}) =>
  mocks.getUserProfile.mockResolvedValue({
    data: {
      id: 'ACoGRACE',
      specifics,
      ...profile,
    },
  });

beforeEach(() => {
  vi.resetAllMocks();
  mocks.listConnections.mockResolvedValue([
    {
      id: 'connection-ada',
      externalAccountId: 'acc_ada',
      scope: 'USER',
      userWorkspaceId: CONTEXT.userWorkspaceId,
    },
  ]);
  mockProfile({});
  mocks.getClassicCompanyProfile.mockResolvedValue({
    data: {
      id: '1234',
      name: 'Twenty',
      industry: ['Software'],
      insights: { headcount: 80 },
      locations: [
        { is_headquarter: false, country_code: 'US', city: 'San Francisco' },
        { is_headquarter: true, country_code: 'FR', city: 'Paris' },
      ],
    },
  });
  mocks.getPostsList.mockResolvedValue({ data: { data: [POST] } });
  mocks.addPostComment.mockResolvedValue({ data: { id: 'comment-1' } });
  mocks.startChat.mockResolvedValue({ data: { chat_id: 'chat-1' } });
});

describe('Enrich Person from LinkedIn', () => {
  it('returns the profile with its current position', async () => {
    mockProfile(
      {
        industry: 'Software',
        network_distance: 'SECOND_DEGREE',
        experience: [
          {
            job_title: 'Former role',
            ended_on: '2020-01-01',
            company: { id: '1', name: 'Old Co' },
          },
          {
            job_title: 'Rear Admiral',
            company: {
              id: '2',
              name: 'US Navy',
              profile_url: 'https://www.linkedin.com/company/us-navy',
            },
          },
        ],
      },
      {
        first_name: 'Grace',
        last_name: 'Hopper',
        description: 'Computer scientist',
        emails: ['grace@navy.mil'],
      },
    );

    const result = await enrichPerson.linkedinEnrichPersonActionHandler(
      PERSON_INPUT,
      CONTEXT,
    );

    expect(mocks.getUserProfile).toHaveBeenCalledExactlyOnceWith({
      ...UNIPILE_OPTIONS,
      path: { account_id: 'acc_ada', user_id: 'grace-hopper' },
      query: { with_sections: ['linkedin_experience_preview'] },
    });
    expect(result).toMatchObject({
      providerId: 'ACoGRACE',
      firstName: 'Grace',
      lastName: 'Hopper',
      headline: 'Computer scientist',
      industry: 'Software',
      jobTitle: 'Rear Admiral',
      companyName: 'US Navy',
      companyProfileUrl: 'https://www.linkedin.com/company/us-navy',
      networkDistance: 'SECOND_DEGREE',
      emails: ['grace@navy.mil'],
      phoneNumbers: [],
    });
    expect(mocks.kvSet).toHaveBeenCalledWith(
      'linkedin-provider-id:grace-hopper',
      'ACoGRACE',
    );
  });

  it('returns no current position when every job has ended', async () => {
    mockProfile({
      experience: [
        {
          job_title: 'Former role',
          ended_on: '2020-01-01',
          company: { id: '1', name: 'Old Co' },
        },
      ],
    });

    expect(
      await enrichPerson.linkedinEnrichPersonActionHandler(
        PERSON_INPUT,
        CONTEXT,
      ),
    ).toMatchObject({
      jobTitle: null,
      companyName: null,
      companyProfileUrl: null,
    });
  });
});

describe('Enrich Company from LinkedIn', () => {
  it('returns the company with its headquarters', async () => {
    expect(
      await enrichCompany.linkedinEnrichCompanyActionHandler(
        COMPANY_INPUT,
        CONTEXT,
      ),
    ).toMatchObject({
      companyId: '1234',
      name: 'Twenty',
      industry: 'Software',
      employeesCount: 80,
      city: 'Paris',
      countryCode: 'FR',
    });
  });
});

describe('Unfollow LinkedIn Person', () => {
  beforeEach(() => {
    mocks.kvGet.mockResolvedValue('ACoGRACE');
  });

  it('unfollows the profile', async () => {
    mocks.unfollowUser.mockResolvedValue({ data: {} });

    expect(
      await unfollowPerson.linkedinUnfollowPersonActionHandler(
        PERSON_INPUT,
        CONTEXT,
      ),
    ).toEqual({ status: 'unfollowed' });
    expect(mocks.unfollowUser).toHaveBeenCalledExactlyOnceWith({
      ...UNIPILE_OPTIONS,
      path: { account_id: 'acc_ada', user_id: 'ACoGRACE' },
    });
  });

  it('succeeds when the profile is not followed', async () => {
    mocks.unfollowUser.mockRejectedValue({ status: 422, title: 'Invalid' });
    mocks.listUserFollowing.mockResolvedValue({ data: { data: [] } });

    expect(
      await unfollowPerson.linkedinUnfollowPersonActionHandler(
        PERSON_INPUT,
        CONTEXT,
      ),
    ).toEqual({ status: 'notFollowing' });
  });

  it('keeps the error when the profile is still followed', async () => {
    mocks.unfollowUser.mockRejectedValue({ status: 422, title: 'Invalid' });
    mocks.listUserFollowing.mockResolvedValue({
      data: { data: [{ id: 'ACoGRACE' }] },
    });

    await expect(
      unfollowPerson.linkedinUnfollowPersonActionHandler(PERSON_INPUT, CONTEXT),
    ).rejects.toThrow('Unipile unfollow user failed (422): Invalid');
  });

  it('keeps the error when the following list is too long to scan', async () => {
    mocks.unfollowUser.mockRejectedValue({ status: 422, title: 'Invalid' });
    mocks.listUserFollowing.mockResolvedValue({
      data: { data: [{ id: 'ACoOTHER' }], next_cursor: 'next' },
    });

    await expect(
      unfollowPerson.linkedinUnfollowPersonActionHandler(PERSON_INPUT, CONTEXT),
    ).rejects.toThrow('Unipile unfollow user failed (422): Invalid');
    expect(mocks.listUserFollowing).toHaveBeenCalledTimes(10);
  });
});

describe('Remove LinkedIn Connection', () => {
  it('removes the relation', async () => {
    mocks.kvGet.mockResolvedValue('ACoGRACE');
    mocks.deleteRelation.mockResolvedValue({ data: {} });

    expect(
      await removeConnection.linkedinRemoveConnectionActionHandler(
        PERSON_INPUT,
        CONTEXT,
      ),
    ).toEqual({ removed: true });
    expect(mocks.deleteRelation).toHaveBeenCalledExactlyOnceWith({
      ...UNIPILE_OPTIONS,
      path: { account_id: 'acc_ada', user_id: 'ACoGRACE' },
    });
  });
});

describe('Withdraw LinkedIn Connection Request', () => {
  it('cancels the pending sent request', async () => {
    mockProfile({ relation_request: { type: 'sent', id: 'request-1' } });
    mocks.cancelRelationRequest.mockResolvedValue({ data: {} });

    expect(
      await withdrawConnectionRequest.linkedinWithdrawConnectionRequestActionHandler(
        PERSON_INPUT,
        CONTEXT,
      ),
    ).toEqual({ status: 'withdrawn' });
    expect(mocks.cancelRelationRequest).toHaveBeenCalledExactlyOnceWith({
      ...UNIPILE_OPTIONS,
      path: { account_id: 'acc_ada', request_id: 'request-1' },
    });
  });

  it.each([[undefined], [{ type: 'received', id: 'request-1' }]])(
    'does nothing without a sent request (%j)',
    async (relationRequest) => {
      mockProfile({ relation_request: relationRequest });

      expect(
        await withdrawConnectionRequest.linkedinWithdrawConnectionRequestActionHandler(
          PERSON_INPUT,
          CONTEXT,
        ),
      ).toEqual({ status: 'noPendingRequest' });
      expect(mocks.cancelRelationRequest).not.toHaveBeenCalled();
    },
  );
});

describe('Endorse LinkedIn Skill', () => {
  const INPUT = { ...PERSON_INPUT, skillName: ' cobol ' };

  it('endorses the skill matching the name', async () => {
    mockProfile({
      member_id: 'member-1',
      skills: [
        { name: 'Python', endorsement_count: 0, endorsement_id: 1 },
        { name: 'COBOL', endorsement_count: 3, endorsement_id: 2 },
      ],
    });
    mocks.endorseClassicMemberSkill.mockResolvedValue({ data: {} });

    expect(
      await endorseSkill.linkedinEndorseSkillActionHandler(INPUT, CONTEXT),
    ).toEqual({ status: 'endorsed' });
    expect(mocks.endorseClassicMemberSkill).toHaveBeenCalledExactlyOnceWith({
      ...UNIPILE_OPTIONS,
      path: { account_id: 'acc_ada', member_id: 'member-1' },
      body: { skill_id: '2' },
    });
  });

  it('succeeds without endorsing an endorsed skill', async () => {
    mockProfile({
      member_id: 'member-1',
      skills: [
        {
          name: 'COBOL',
          endorsement_count: 3,
          endorsement_id: 2,
          endorsed: true,
        },
      ],
    });

    expect(
      await endorseSkill.linkedinEndorseSkillActionHandler(INPUT, CONTEXT),
    ).toEqual({ status: 'alreadyEndorsed' });
    expect(mocks.endorseClassicMemberSkill).not.toHaveBeenCalled();
  });

  it('fails on a skill the profile does not list', async () => {
    mockProfile({ member_id: 'member-1', skills: [] });

    await expect(
      endorseSkill.linkedinEndorseSkillActionHandler(INPUT, CONTEXT),
    ).rejects.toThrow('"cobol" is not among the skills of this profile.');
  });

  it('requires a skill name before any lookup', async () => {
    await expect(
      endorseSkill.linkedinEndorseSkillActionHandler(
        { ...PERSON_INPUT, skillName: ' ' },
        CONTEXT,
      ),
    ).rejects.toThrow('skillName is required.');
    expect(mocks.getUserProfile).not.toHaveBeenCalled();
  });
});

describe('React to Latest LinkedIn Post', () => {
  beforeEach(() => {
    mocks.kvGet.mockResolvedValue('ACoGRACE');
  });

  it('reacts to the latest post, liking by default', async () => {
    mocks.addPostReaction.mockResolvedValue({ data: {} });

    expect(
      await reactToLatestPost.linkedinReactToLatestPostActionHandler(
        PERSON_INPUT,
        CONTEXT,
      ),
    ).toEqual({ status: 'reacted', postId: 'post-1', postUrl: POST.share_url });
    expect(mocks.getPostsList).toHaveBeenCalledExactlyOnceWith({
      ...UNIPILE_OPTIONS,
      path: { account_id: 'acc_ada', user_id: 'ACoGRACE' },
      query: { limit: 1 },
    });
    expect(mocks.addPostReaction).toHaveBeenCalledExactlyOnceWith({
      ...UNIPILE_OPTIONS,
      path: { account_id: 'acc_ada', post_id: 'post-1' },
      body: { reaction: 'linkedin_like' },
    });
  });

  it('does not react twice', async () => {
    mocks.getPostsList.mockResolvedValue({
      data: { data: [{ ...POST, user_reacted: 'linkedin_like' }] },
    });

    expect(
      await reactToLatestPost.linkedinReactToLatestPostActionHandler(
        { ...PERSON_INPUT, reaction: 'celebrate' },
        CONTEXT,
      ),
    ).toMatchObject({ status: 'alreadyReacted' });
    expect(mocks.addPostReaction).not.toHaveBeenCalled();
  });

  it('succeeds without a post', async () => {
    mocks.getPostsList.mockResolvedValue({ data: { data: [] } });

    expect(
      await reactToLatestPost.linkedinReactToLatestPostActionHandler(
        PERSON_INPUT,
        CONTEXT,
      ),
    ).toEqual({ status: 'noPost', postId: null, postUrl: null });
  });

  it('rejects an unknown reaction', async () => {
    await expect(
      reactToLatestPost.linkedinReactToLatestPostActionHandler(
        { ...PERSON_INPUT, reaction: 'dislike' },
        CONTEXT,
      ),
    ).rejects.toThrow('"dislike" is not a LinkedIn reaction.');
  });
});

describe('Comment on Latest LinkedIn Post', () => {
  const INPUT = { ...PERSON_INPUT, commentText: ' Great read ' };

  beforeEach(() => {
    mocks.kvGet.mockResolvedValue('ACoGRACE');
  });

  it('comments on the latest post', async () => {
    expect(
      await commentOnLatestPost.linkedinCommentOnLatestPostActionHandler(
        INPUT,
        CONTEXT,
      ),
    ).toEqual({
      status: 'commented',
      commentId: 'comment-1',
      postId: 'post-1',
      postUrl: POST.share_url,
    });
    expect(mocks.addPostComment).toHaveBeenCalledExactlyOnceWith({
      ...UNIPILE_OPTIONS,
      path: { account_id: 'acc_ada', post_id: 'post-1' },
      body: { text: 'Great read' },
    });
  });

  it('fails when comments are turned off', async () => {
    mocks.getPostsList.mockResolvedValue({
      data: { data: [{ ...POST, permissions: { can_post_comments: false } }] },
    });

    await expect(
      commentOnLatestPost.linkedinCommentOnLatestPostActionHandler(
        INPUT,
        CONTEXT,
      ),
    ).rejects.toThrow('Comments are turned off');
  });
});

describe('Send LinkedIn InMail', () => {
  it('starts an InMail conversation', async () => {
    mocks.kvGet.mockResolvedValue('ACoGRACE');

    expect(
      await sendInmail.linkedinSendInmailActionHandler(
        { ...PERSON_INPUT, messageText: 'Hello Grace' },
        CONTEXT,
      ),
    ).toEqual({ chatId: 'chat-1' });
    expect(mocks.startChat).toHaveBeenCalledExactlyOnceWith({
      ...UNIPILE_OPTIONS,
      path: { account_id: 'acc_ada' },
      body: {
        text: 'Hello Grace',
        users_ids: 'ACoGRACE',
        specifics: { linkedin: { classic: { inmail: true } } },
      },
    });
  });
});

describe('Search LinkedIn People', () => {
  it('collects pages up to the requested number of results', async () => {
    mocks.performClassicPeopleSearch
      .mockResolvedValueOnce({
        data: {
          data: [
            {
              id: 'ACo1',
              display_name: 'One',
              network_distance: 'FIRST_DEGREE',
            },
            {
              id: 'ACo2',
              display_name: 'Two',
              network_distance: 'SECOND_DEGREE',
            },
          ],
          next_cursor: 'page-2',
          total_count: 120,
        },
      })
      .mockResolvedValueOnce({
        data: {
          data: [
            {
              id: 'ACo3',
              display_name: 'Three',
              network_distance: 'THIRD_DEGREE',
            },
            {
              id: 'ACo4',
              display_name: 'Four',
              network_distance: 'THIRD_DEGREE',
            },
          ],
          next_cursor: 'page-3',
        },
      });

    const result = await searchPeople.linkedinSearchPeopleActionHandler(
      {
        connectedAccountId: 'connection-ada',
        title: ' CTO ',
        networkDistance: '2nd',
        maxResults: 3,
      },
      CONTEXT,
    );

    expect(result.count).toBe(3);
    expect(result.totalCount).toBe(120);
    expect(result.people.map(({ providerId }) => providerId)).toEqual([
      'ACo1',
      'ACo2',
      'ACo3',
    ]);
    expect(mocks.consumeLinkedinProfileLookupOrThrow).toHaveBeenCalledTimes(2);
    expect(mocks.performClassicPeopleSearch).toHaveBeenLastCalledWith({
      ...UNIPILE_OPTIONS,
      path: { account_id: 'acc_ada' },
      query: { cursor: 'page-2' },
      body: {
        keywords: undefined,
        network_distance: 2,
        advanced_keywords: {
          first_name: undefined,
          last_name: undefined,
          title: 'CTO',
          company: undefined,
        },
      },
    });
  });

  it('requires a search criterion', async () => {
    await expect(
      searchPeople.linkedinSearchPeopleActionHandler(
        { connectedAccountId: 'connection-ada', networkDistance: '1st' },
        CONTEXT,
      ),
    ).rejects.toThrow('Fill at least one of');
  });

  it.each([0, -1, 2.5, 'ten'])(
    'rejects an invalid max results (%j)',
    async (maxResults) => {
      await expect(
        searchPeople.linkedinSearchPeopleActionHandler(
          { connectedAccountId: 'connection-ada', keywords: 'cto', maxResults },
          CONTEXT,
        ),
      ).rejects.toThrow('maxResults must be a positive whole number.');
    },
  );
});

describe('Search LinkedIn Companies', () => {
  it('stops at the last page', async () => {
    mocks.performClassicCompaniesSearch.mockResolvedValue({
      data: { data: [{ id: '1234', display_name: 'Twenty' }] },
    });

    const result = await searchCompanies.linkedinSearchCompaniesActionHandler(
      { connectedAccountId: 'connection-ada', keywords: 'crm' },
      CONTEXT,
    );

    expect(result).toMatchObject({
      count: 1,
      companies: [{ companyId: '1234', name: 'Twenty' }],
    });
    expect(mocks.performClassicCompaniesSearch).toHaveBeenCalledOnce();
  });
});

describe('Save to Sales Navigator lists', () => {
  it('saves a lead with its provider id', async () => {
    mocks.kvGet.mockResolvedValue('ACoGRACE');
    mocks.saveSalesLeadToList.mockResolvedValue({ data: {} });

    expect(
      await saveSalesNavigatorLead.linkedinSaveSalesNavigatorLeadActionHandler(
        { ...PERSON_INPUT, listId: 'list-1' },
        CONTEXT,
      ),
    ).toEqual({ saved: true });
    expect(mocks.saveSalesLeadToList).toHaveBeenCalledExactlyOnceWith({
      ...UNIPILE_OPTIONS,
      path: { account_id: 'acc_ada', list_id: 'list-1' },
      body: { user_id: 'ACoGRACE' },
    });
  });

  it('saves an account with its company id', async () => {
    mocks.saveSalesAccountToList.mockResolvedValue({ data: {} });

    await saveSalesNavigatorAccount.linkedinSaveSalesNavigatorAccountActionHandler(
      { ...COMPANY_INPUT, listId: 'list-2' },
      CONTEXT,
    );

    expect(mocks.saveSalesAccountToList).toHaveBeenCalledExactlyOnceWith({
      ...UNIPILE_OPTIONS,
      path: { account_id: 'acc_ada', list_id: 'list-2' },
      body: { company_id: '1234' },
    });
  });

  it('requires a list', async () => {
    await expect(
      saveSalesNavigatorLead.linkedinSaveSalesNavigatorLeadActionHandler(
        PERSON_INPUT,
        CONTEXT,
      ),
    ).rejects.toThrow('listId is required.');
  });

  it('lists the lead lists of the chosen account', async () => {
    mocks.getSalesLeadLists.mockResolvedValue({
      data: { data: [{ id: 'list-1', name: 'Q1 targets' }] },
    });

    expect(
      await listSalesNavigatorLeadListOptions.linkedinListSalesNavigatorLeadListOptionsHandler(
        { connectedAccountId: 'connection-ada' },
        CONTEXT,
      ),
    ).toEqual([{ value: 'list-1', label: 'Q1 targets' }]);
  });

  it('lists nothing for an account of someone else', async () => {
    expect(
      await listSalesNavigatorLeadListOptions.linkedinListSalesNavigatorLeadListOptionsHandler(
        { connectedAccountId: 'connection-grace' },
        CONTEXT,
      ),
    ).toEqual([]);
    expect(mocks.getSalesLeadLists).not.toHaveBeenCalled();
  });
});

describe.each([
  enrichPerson,
  enrichCompany,
  unfollowPerson,
  removeConnection,
  withdrawConnectionRequest,
  endorseSkill,
  reactToLatestPost,
  commentOnLatestPost,
  sendInmail,
  searchPeople,
  searchCompanies,
  saveSalesNavigatorLead,
  saveSalesNavigatorAccount,
])('LinkedIn workflow action definition %#', ({ default: definition }) => {
  it('passes SDK validation', () => {
    expect(definition.success).toBe(true);
  });
});
