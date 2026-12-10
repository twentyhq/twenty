import gql from 'graphql-tag';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { createOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/create-one-field-metadata.util';
import { createOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/create-one-object-metadata.util';
import { createRelationBetweenObjects } from 'test/integration/metadata/suites/object-metadata/utils/create-relation-between-objects.util';
import { deleteOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/delete-one-object-metadata.util';
import { updateOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/update-one-object-metadata.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { FieldMetadataType, RelationType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

const TEAM_NAME_SINGULAR = 'aggregateFunctionTeam';
const MEMBER_NAME_SINGULAR = 'aggregateFunctionMember';

const TEAM_GQL_FIELDS = 'memberNicknames activeMemberEmails';

describe('Stored formula aggregate functions', () => {
  let teamObjectMetadataId: string;
  let memberObjectMetadataId: string;
  let firstTeamId: string;
  let secondTeamId: string;
  let firstMemberId: string;

  const createObject = async (nameSingular: string): Promise<string> => {
    const {
      data: {
        createOneObject: { id },
      },
    } = await createOneObjectMetadata({
      expectToFail: false,
      input: {
        nameSingular,
        namePlural: `${nameSingular}s`,
        labelSingular: nameSingular,
        labelPlural: `${nameSingular}s`,
        icon: 'IconBox',
        isLabelSyncedWithName: false,
      },
    });

    return id;
  };

  const createField = ({
    objectMetadataId,
    name,
    type,
    expression,
  }: {
    objectMetadataId: string;
    name: string;
    type: FieldMetadataType;
    expression?: string;
  }) =>
    createOneFieldMetadata({
      expectToFail: false,
      input: {
        name,
        label: name,
        type,
        objectMetadataId,
        isLabelSyncedWithName: false,
        ...(isDefined(expression)
          ? { formula: { expression, evaluation: 'STORED' } }
          : {}),
      },
    });

  const runGraphqlOperation = async ({
    query,
    variables = {},
  }: {
    query: string;
    variables?: Record<string, unknown>;
  }) => {
    const response = await makeGraphqlApiRequest({
      query: gql(query),
      variables,
    });

    expect(response.body.errors).toBeUndefined();

    return response.body.data;
  };

  const createTeam = async (name: string): Promise<string> =>
    (
      await runGraphqlOperation({
        query: `mutation CreateTeam($name: String!) {
          createAggregateFunctionTeam(data: { name: $name }) { id }
        }`,
        variables: { name },
      })
    ).createAggregateFunctionTeam.id;

  const createMember = async (data: Record<string, unknown>): Promise<string> =>
    (
      await runGraphqlOperation({
        query: `mutation CreateMember($data: AggregateFunctionMemberCreateInput!) {
          createAggregateFunctionMember(data: $data) { id }
        }`,
        variables: { data },
      })
    ).createAggregateFunctionMember.id;

  const updateMember = ({
    id,
    data,
  }: {
    id: string;
    data: Record<string, unknown>;
  }) =>
    runGraphqlOperation({
      query: `mutation UpdateMember($id: UUID!, $data: AggregateFunctionMemberUpdateInput!) {
        updateAggregateFunctionMember(id: $id, data: $data) { id }
      }`,
      variables: { id, data },
    });

  const findTeam = async ({
    id,
    gqlFields = TEAM_GQL_FIELDS,
  }: {
    id: string;
    gqlFields?: string;
  }) => {
    await waitForAllJobsToFinish();

    return (
      await runGraphqlOperation({
        query: `query FindTeam($id: UUID!) {
          aggregateFunctionTeam(filter: { id: { eq: $id } }) { ${gqlFields} }
        }`,
        variables: { id },
      })
    ).aggregateFunctionTeam;
  };

  beforeAll(async () => {
    teamObjectMetadataId = await createObject(TEAM_NAME_SINGULAR);
    memberObjectMetadataId = await createObject(MEMBER_NAME_SINGULAR);

    for (const [name, type] of [
      ['nickname', FieldMetadataType.TEXT],
      ['isActive', FieldMetadataType.BOOLEAN],
      ['emails', FieldMetadataType.EMAILS],
    ] as const) {
      await createField({
        objectMetadataId: memberObjectMetadataId,
        name,
        type,
      });
    }

    await createRelationBetweenObjects({
      objectMetadataId: memberObjectMetadataId,
      targetObjectMetadataId: teamObjectMetadataId,
      type: FieldMetadataType.RELATION,
      relationType: RelationType.MANY_TO_ONE,
      name: 'team',
      label: 'Team',
      targetFieldLabel: 'Members',
    });

    firstTeamId = await createTeam('Engineering');
    secondTeamId = await createTeam('Sales');

    // Created one by one before the formulas, so the backfill orders them by creation
    firstMemberId = await createMember({
      nickname: 'Ada',
      isActive: true,
      emails: { primaryEmail: 'ada@example.com' },
      teamId: firstTeamId,
    });
    await createMember({ nickname: '', isActive: true, teamId: firstTeamId });
    await createMember({
      nickname: 'Grace',
      isActive: false,
      emails: { primaryEmail: 'grace@example.com' },
      teamId: firstTeamId,
    });

    await createField({
      objectMetadataId: teamObjectMetadataId,
      name: 'memberNicknames',
      type: FieldMetadataType.TEXT,
      expression: 'join(members.nickname)',
    });
    await createField({
      objectMetadataId: teamObjectMetadataId,
      name: 'activeMemberEmails',
      type: FieldMetadataType.TEXT,
      expression: 'join(members.emails.primaryEmail, members.isActive)',
    });
  });

  afterAll(async () => {
    for (const objectMetadataId of [
      memberObjectMetadataId,
      teamObjectMetadataId,
    ]) {
      await updateOneObjectMetadata({
        expectToFail: false,
        input: {
          idToUpdate: objectMetadataId,
          updatePayload: { isActive: false },
        },
      });
      await deleteOneObjectMetadata({
        expectToFail: false,
        input: { idToDelete: objectMetadataId },
      });
    }
  });

  describe('join', () => {
    it('should backfill the values of the related records, oldest first, skipping empty ones', async () => {
      expect(await findTeam({ id: firstTeamId })).toEqual({
        memberNicknames: 'Ada, Grace',
        activeMemberEmails: 'ada@example.com',
      });
    });

    it('should leave a record without related values empty', async () => {
      expect(await findTeam({ id: secondTeamId })).toEqual({
        memberNicknames: '',
        activeMemberEmails: '',
      });
    });

    it('should recompute when a joined or filtered field changes', async () => {
      await updateMember({
        id: firstMemberId,
        data: { nickname: 'Ada L.', isActive: false },
      });

      expect(await findTeam({ id: firstTeamId })).toEqual({
        memberNicknames: 'Ada L., Grace',
        activeMemberEmails: '',
      });
    });

    it('should count the values past the cap instead of joining them', async () => {
      await runGraphqlOperation({
        query: `mutation CreateMembers($data: [AggregateFunctionMemberCreateInput!]!) {
          createAggregateFunctionMembers(data: $data) { id }
        }`,
        variables: {
          data: Array.from({ length: 52 }, (_, index) => ({
            nickname: `Member ${index + 1}`,
            teamId: secondTeamId,
          })),
        },
      });

      const { memberNicknames } = await findTeam({ id: secondTeamId });
      const values = memberNicknames.split(', ');

      expect(values).toHaveLength(51);
      expect(values.at(-1)).toBe('+2');
      expect(new Set(values.slice(0, 50)).size).toBe(50);
    });
  });

  describe('countUnique', () => {
    const COUNT_UNIQUE_GQL_FIELDS = 'nicknameCount activeEmailCount';

    beforeAll(async () => {
      for (const [name, expression] of [
        ['nicknameCount', 'countUnique(members.nickname)'],
        [
          'activeEmailCount',
          'countUnique(members.emails.primaryEmail, members.isActive)',
        ],
      ]) {
        await createField({
          objectMetadataId: teamObjectMetadataId,
          name,
          type: FieldMetadataType.NUMBER,
          expression,
        });
      }
    });

    it('should backfill the number of different values, leaving out empty ones', async () => {
      expect(
        await findTeam({ id: firstTeamId, gqlFields: COUNT_UNIQUE_GQL_FIELDS }),
      ).toEqual({
        nicknameCount: 2,
        activeEmailCount: 0,
      });
      expect(
        await findTeam({
          id: secondTeamId,
          gqlFields: COUNT_UNIQUE_GQL_FIELDS,
        }),
      ).toEqual({
        nicknameCount: 52,
        activeEmailCount: 0,
      });
    });

    it('should count a repeated value once', async () => {
      for (const email of ['grace@example.com', 'grace@example.com']) {
        await createMember({
          nickname: 'Grace',
          isActive: true,
          emails: { primaryEmail: email },
          teamId: firstTeamId,
        });
      }

      expect(
        await findTeam({ id: firstTeamId, gqlFields: COUNT_UNIQUE_GQL_FIELDS }),
      ).toEqual({
        nicknameCount: 2,
        activeEmailCount: 1,
      });
    });
  });

  describe('first and last', () => {
    const FIRST_AND_LAST_GQL_FIELDS =
      'firstNickname lastActiveEmail lastMemberIsActive';

    beforeAll(async () => {
      for (const [name, type, expression] of [
        ['firstNickname', FieldMetadataType.TEXT, 'first(members.nickname)'],
        [
          'lastActiveEmail',
          FieldMetadataType.TEXT,
          'last(members.emails.primaryEmail, members.isActive)',
        ],
        [
          'lastMemberIsActive',
          FieldMetadataType.BOOLEAN,
          'last(members.isActive)',
        ],
      ] as const) {
        await createField({
          objectMetadataId: teamObjectMetadataId,
          name,
          type,
          expression,
        });
      }
    });

    it('should backfill the values of the oldest and newest related records that have one', async () => {
      expect(
        await findTeam({
          id: firstTeamId,
          gqlFields: FIRST_AND_LAST_GQL_FIELDS,
        }),
      ).toEqual({
        firstNickname: 'Ada L.',
        lastActiveEmail: 'grace@example.com',
        lastMemberIsActive: true,
      });
    });

    it('should move to the next value when the first one is emptied', async () => {
      await updateMember({ id: firstMemberId, data: { nickname: '' } });

      expect(
        await findTeam({
          id: firstTeamId,
          gqlFields: FIRST_AND_LAST_GQL_FIELDS,
        }),
      ).toEqual({
        firstNickname: 'Grace',
        lastActiveEmail: 'grace@example.com',
        lastMemberIsActive: true,
      });
    });

    it('should leave a record without related values empty', async () => {
      const teamId = await createTeam('Support');

      expect(
        await findTeam({ id: teamId, gqlFields: FIRST_AND_LAST_GQL_FIELDS }),
      ).toEqual({
        firstNickname: '',
        lastActiveEmail: '',
        lastMemberIsActive: false,
      });
    });
  });
});
