import { buildDefaultObjectManifest } from 'test/integration/metadata/suites/application/utils/build-default-object-manifest.util';
import {
  createWorkspaceCustomApplicationSyncWorkspace,
  type WorkspaceCustomApplicationSyncWorkspace,
} from 'test/integration/metadata/suites/application/utils/create-workspace-custom-application-sync-workspace.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import {
  type FieldManifest,
  type Manifest,
  type ObjectManifest,
  type RowLevelPermissionRulePredicateManifest,
} from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import {
  FieldMetadataType,
  RelationOnDeleteAction,
  RelationType,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';
import { v4 as uuidv4 } from 'uuid';

const COMPANY = STANDARD_OBJECTS.company;
const WORKSPACE_MEMBER = STANDARD_OBJECTS.workspaceMember;

const SEAT_OBJECT_UNIVERSAL_IDENTIFIER = uuidv4();
const SEAT_NAME_FIELD_UNIVERSAL_IDENTIFIER = uuidv4();
const SEAT_RANK_FIELD_UNIVERSAL_IDENTIFIER = uuidv4();
const SEAT_ROLE_FIELD_UNIVERSAL_IDENTIFIER = uuidv4();
const SEAT_COMPANY_FIELD_UNIVERSAL_IDENTIFIER = uuidv4();
const SEAT_MEMBER_FIELD_UNIVERSAL_IDENTIFIER = uuidv4();
const COMPANY_SEATS_FIELD_UNIVERSAL_IDENTIFIER = uuidv4();
const MEMBER_SEATS_FIELD_UNIVERSAL_IDENTIFIER = uuidv4();

const SEAT_FIELDS: ObjectManifest['fields'] = [
  {
    universalIdentifier: SEAT_NAME_FIELD_UNIVERSAL_IDENTIFIER,
    type: FieldMetadataType.TEXT,
    name: 'name',
    label: 'Name',
  },
  {
    universalIdentifier: SEAT_RANK_FIELD_UNIVERSAL_IDENTIFIER,
    type: FieldMetadataType.NUMBER,
    name: 'seatRank',
    label: 'Seat rank',
  },
  {
    universalIdentifier: SEAT_ROLE_FIELD_UNIVERSAL_IDENTIFIER,
    type: FieldMetadataType.SELECT,
    name: 'seatRole',
    label: 'Seat role',
    options: ['LEAD', 'DEPUTY', 'MEMBER'].map((value, position) => ({
      id: uuidv4(),
      label: value,
      value,
      color: 'blue',
      position,
    })),
  },
  {
    universalIdentifier: SEAT_COMPANY_FIELD_UNIVERSAL_IDENTIFIER,
    type: FieldMetadataType.RELATION,
    name: 'company',
    label: 'Company',
    relationTargetFieldMetadataUniversalIdentifier:
      COMPANY_SEATS_FIELD_UNIVERSAL_IDENTIFIER,
    relationTargetObjectMetadataUniversalIdentifier:
      COMPANY.universalIdentifier,
    universalSettings: {
      relationType: RelationType.MANY_TO_ONE,
      joinColumnName: 'companyId',
      onDelete: RelationOnDeleteAction.SET_NULL,
    },
  },
  {
    universalIdentifier: SEAT_MEMBER_FIELD_UNIVERSAL_IDENTIFIER,
    type: FieldMetadataType.RELATION,
    name: 'member',
    label: 'Member',
    relationTargetFieldMetadataUniversalIdentifier:
      MEMBER_SEATS_FIELD_UNIVERSAL_IDENTIFIER,
    relationTargetObjectMetadataUniversalIdentifier:
      WORKSPACE_MEMBER.universalIdentifier,
    universalSettings: {
      relationType: RelationType.MANY_TO_ONE,
      joinColumnName: 'memberId',
      onDelete: RelationOnDeleteAction.SET_NULL,
    },
  },
];

const SEATS_FIELDS: FieldManifest[] = [
  {
    universalIdentifier: COMPANY_SEATS_FIELD_UNIVERSAL_IDENTIFIER,
    type: FieldMetadataType.RELATION,
    name: 'memberRelationSeats',
    label: 'Member relation seats',
    objectUniversalIdentifier: COMPANY.universalIdentifier,
    relationTargetFieldMetadataUniversalIdentifier:
      SEAT_COMPANY_FIELD_UNIVERSAL_IDENTIFIER,
    relationTargetObjectMetadataUniversalIdentifier:
      SEAT_OBJECT_UNIVERSAL_IDENTIFIER,
    universalSettings: { relationType: RelationType.ONE_TO_MANY },
  },
  {
    universalIdentifier: MEMBER_SEATS_FIELD_UNIVERSAL_IDENTIFIER,
    type: FieldMetadataType.RELATION,
    name: 'memberRelationSeats',
    label: 'Member relation seats',
    objectUniversalIdentifier: WORKSPACE_MEMBER.universalIdentifier,
    relationTargetFieldMetadataUniversalIdentifier:
      SEAT_MEMBER_FIELD_UNIVERSAL_IDENTIFIER,
    relationTargetObjectMetadataUniversalIdentifier:
      SEAT_OBJECT_UNIVERSAL_IDENTIFIER,
    universalSettings: { relationType: RelationType.ONE_TO_MANY },
  },
];

type MemberSidePredicate = Pick<
  RowLevelPermissionRulePredicateManifest,
  | 'workspaceMemberFieldUniversalIdentifier'
  | 'workspaceMemberRelationFieldUniversalIdentifier'
  | 'workspaceMemberRelationFilterFieldUniversalIdentifier'
  | 'workspaceMemberRelationFilterValues'
>;

const THROUGH_MEMBER_SEATS: MemberSidePredicate = {
  workspaceMemberFieldUniversalIdentifier:
    SEAT_COMPANY_FIELD_UNIVERSAL_IDENTIFIER,
  workspaceMemberRelationFieldUniversalIdentifier:
    MEMBER_SEATS_FIELD_UNIVERSAL_IDENTIFIER,
};

const THROUGH_MEMBER_LEAD_SEATS: MemberSidePredicate = {
  ...THROUGH_MEMBER_SEATS,
  workspaceMemberRelationFilterFieldUniversalIdentifier:
    SEAT_ROLE_FIELD_UNIVERSAL_IDENTIFIER,
  workspaceMemberRelationFilterValues: ['LEAD'],
};

type RoleUniversalIdentifiers = {
  role: string;
  rule: string;
  predicate: string;
};

const buildRoleUniversalIdentifiers = (): RoleUniversalIdentifiers => ({
  role: uuidv4(),
  rule: uuidv4(),
  predicate: uuidv4(),
});

const buildManifest = ({
  workspace,
  universalIdentifiers,
  memberSidePredicate,
  seatFields = SEAT_FIELDS,
}: {
  workspace: WorkspaceCustomApplicationSyncWorkspace;
  universalIdentifiers: RoleUniversalIdentifiers;
  memberSidePredicate: MemberSidePredicate;
  seatFields?: ObjectManifest['fields'];
}): Manifest => ({
  ...workspace.manifest,
  objects: [
    ...workspace.manifest.objects,
    buildDefaultObjectManifest({
      applicationUniversalIdentifier:
        workspace.manifest.application.universalIdentifier,
      universalIdentifier: SEAT_OBJECT_UNIVERSAL_IDENTIFIER,
      nameSingular: 'memberRelationSeat',
      namePlural: 'memberRelationSeats',
      labelSingular: 'Member relation seat',
      labelPlural: 'Member relation seats',
      labelIdentifierFieldMetadataUniversalIdentifier:
        SEAT_NAME_FIELD_UNIVERSAL_IDENTIFIER,
      additionalFields: seatFields,
    }),
  ],
  fields: [...workspace.manifest.fields, ...SEATS_FIELDS],
  roles: [
    ...workspace.manifest.roles,
    {
      universalIdentifier: universalIdentifiers.role,
      label: 'Member relation RLS test role',
      recordsPermissions: {
        objects: [
          {
            objectUniversalIdentifier: COMPANY.universalIdentifier,
            rowLevelRecordsPermissions: [
              {
                universalIdentifier: universalIdentifiers.rule,
                canReadRecords: true,
                predicates: [
                  {
                    universalIdentifier: universalIdentifiers.predicate,
                    fieldUniversalIdentifier:
                      COMPANY.fields.id.universalIdentifier,
                    operand: RowLevelPermissionPredicateOperand.IS,
                    ...memberSidePredicate,
                  },
                ],
              },
            ],
          },
        ],
      },
    },
  ],
});

type PredicateRow = {
  id: string;
  workspaceMemberFieldUniversalIdentifier: string | null;
  workspaceMemberRelationFieldUniversalIdentifier: string | null;
  workspaceMemberRelationFilterFieldUniversalIdentifier: string | null;
  workspaceMemberRelationFilterValues: string[] | null;
};

const findPredicateRows = async ({
  workspaceId,
  predicateUniversalIdentifier,
}: {
  workspaceId: string;
  predicateUniversalIdentifier: string;
}): Promise<PredicateRow[]> =>
  globalThis.testDataSource.query(
    `SELECT predicate.id,
            predicate."workspaceMemberRelationFilterValues",
            "memberField"."universalIdentifier" AS "workspaceMemberFieldUniversalIdentifier",
            "relationField"."universalIdentifier" AS "workspaceMemberRelationFieldUniversalIdentifier",
            "filterField"."universalIdentifier" AS "workspaceMemberRelationFilterFieldUniversalIdentifier"
     FROM core."rowLevelPermissionPredicate" predicate
     LEFT JOIN core."fieldMetadata" "memberField"
       ON "memberField".id = predicate."workspaceMemberFieldMetadataId"
     LEFT JOIN core."fieldMetadata" "relationField"
       ON "relationField".id = predicate."workspaceMemberRelationFieldMetadataId"
     LEFT JOIN core."fieldMetadata" "filterField"
       ON "filterField".id = predicate."workspaceMemberRelationFilterFieldMetadataId"
     WHERE predicate."universalIdentifier" = $1 AND predicate."workspaceId" = $2
       AND predicate."deletedAt" IS NULL`,
    [predicateUniversalIdentifier, workspaceId],
  );

describe('Manifest sync - row level permission predicate reading member values through a relation of the workspace member', () => {
  let workspace: WorkspaceCustomApplicationSyncWorkspace;

  const sync = async ({
    universalIdentifiers,
    memberSidePredicate,
  }: {
    universalIdentifiers: RoleUniversalIdentifiers;
    memberSidePredicate: MemberSidePredicate;
  }) => {
    const { errors } = await syncApplication({
      manifest: buildManifest({
        workspace,
        universalIdentifiers,
        memberSidePredicate,
      }),
      inferDeletionFromMissingEntities: true,
      expectToFail: false,
      token: workspace.accessToken,
    });

    expect(errors).toBeUndefined();
  };

  const findPredicateRowsOfRole = (
    universalIdentifiers: RoleUniversalIdentifiers,
  ) =>
    findPredicateRows({
      workspaceId: workspace.workspaceId,
      predicateUniversalIdentifier: universalIdentifiers.predicate,
    });

  beforeAll(async () => {
    workspace = await createWorkspaceCustomApplicationSyncWorkspace();
  }, 120000);

  afterAll(async () => {
    await workspace.deleteWorkspace();
  }, 120000);

  it('resolves the relation of the workspace member declared on a predicate', async () => {
    const universalIdentifiers = buildRoleUniversalIdentifiers();

    await sync({
      universalIdentifiers,
      memberSidePredicate: THROUGH_MEMBER_SEATS,
    });

    expect(await findPredicateRowsOfRole(universalIdentifiers)).toMatchObject([
      {
        workspaceMemberFieldUniversalIdentifier:
          SEAT_COMPANY_FIELD_UNIVERSAL_IDENTIFIER,
        workspaceMemberRelationFieldUniversalIdentifier:
          MEMBER_SEATS_FIELD_UNIVERSAL_IDENTIFIER,
        workspaceMemberRelationFilterFieldUniversalIdentifier: null,
        workspaceMemberRelationFilterValues: null,
      },
    ]);
  }, 60000);

  it('resolves the filter declared on the relation, then updates and removes it in place on re-sync', async () => {
    const universalIdentifiers = buildRoleUniversalIdentifiers();

    await sync({
      universalIdentifiers,
      memberSidePredicate: THROUGH_MEMBER_LEAD_SEATS,
    });

    const [createdPredicate] =
      await findPredicateRowsOfRole(universalIdentifiers);

    expect(createdPredicate).toMatchObject({
      workspaceMemberRelationFieldUniversalIdentifier:
        MEMBER_SEATS_FIELD_UNIVERSAL_IDENTIFIER,
      workspaceMemberRelationFilterFieldUniversalIdentifier:
        SEAT_ROLE_FIELD_UNIVERSAL_IDENTIFIER,
      workspaceMemberRelationFilterValues: ['LEAD'],
    });

    await sync({
      universalIdentifiers,
      memberSidePredicate: {
        ...THROUGH_MEMBER_LEAD_SEATS,
        workspaceMemberRelationFilterValues: ['LEAD', 'DEPUTY'],
      },
    });

    expect(await findPredicateRowsOfRole(universalIdentifiers)).toMatchObject([
      {
        id: createdPredicate.id,
        workspaceMemberRelationFilterValues: ['LEAD', 'DEPUTY'],
      },
    ]);

    await sync({
      universalIdentifiers,
      memberSidePredicate: THROUGH_MEMBER_SEATS,
    });

    expect(await findPredicateRowsOfRole(universalIdentifiers)).toMatchObject([
      {
        id: createdPredicate.id,
        workspaceMemberRelationFieldUniversalIdentifier:
          MEMBER_SEATS_FIELD_UNIVERSAL_IDENTIFIER,
        workspaceMemberRelationFilterFieldUniversalIdentifier: null,
        workspaceMemberRelationFilterValues: null,
      },
    ]);
  }, 120000);

  it('refuses a release deleting the filter field its predicate stops reading, as the database would drop the predicate with the field', async () => {
    const universalIdentifiers = buildRoleUniversalIdentifiers();

    await sync({
      universalIdentifiers,
      memberSidePredicate: THROUGH_MEMBER_LEAD_SEATS,
    });

    const { errors } = await syncApplication({
      manifest: buildManifest({
        workspace,
        universalIdentifiers,
        memberSidePredicate: THROUGH_MEMBER_SEATS,
        seatFields: SEAT_FIELDS.filter(
          ({ universalIdentifier }) =>
            universalIdentifier !== SEAT_ROLE_FIELD_UNIVERSAL_IDENTIFIER,
        ),
      }),
      inferDeletionFromMissingEntities: true,
      expectToFail: true,
      token: workspace.accessToken,
    });

    expect(JSON.stringify(errors)).toContain(
      'Field seatRole is used by 1 row-level permission predicate(s)',
    );
    expect(await findPredicateRowsOfRole(universalIdentifiers)).toHaveLength(1);
  }, 60000);

  it.each<{
    title: string;
    memberSidePredicate: MemberSidePredicate;
    expectedMessage: string;
  }>([
    {
      title: 'a relation that is not a one-to-many of the workspace member',
      memberSidePredicate: {
        ...THROUGH_MEMBER_SEATS,
        workspaceMemberRelationFieldUniversalIdentifier:
          COMPANY_SEATS_FIELD_UNIVERSAL_IDENTIFIER,
      },
      expectedMessage:
        'is not a one-to-many relation of the workspaceMember object',
    },
    {
      title: 'a filter without a relation',
      memberSidePredicate: {
        workspaceMemberFieldUniversalIdentifier:
          WORKSPACE_MEMBER.fields.id.universalIdentifier,
        workspaceMemberRelationFilterFieldUniversalIdentifier:
          SEAT_ROLE_FIELD_UNIVERSAL_IDENTIFIER,
        workspaceMemberRelationFilterValues: ['LEAD'],
      },
      expectedMessage:
        'A workspace member relation filter needs a workspace member relation',
    },
    {
      title: 'a filter without values',
      memberSidePredicate: {
        ...THROUGH_MEMBER_LEAD_SEATS,
        workspaceMemberRelationFilterValues: [],
      },
      expectedMessage:
        'A workspace member relation filter needs a field and at least one value',
    },
    {
      title: 'a filter on a field that is not a select, text or boolean',
      memberSidePredicate: {
        ...THROUGH_MEMBER_LEAD_SEATS,
        workspaceMemberRelationFilterFieldUniversalIdentifier:
          SEAT_RANK_FIELD_UNIVERSAL_IDENTIFIER,
      },
      expectedMessage:
        'is not a select, text or boolean field of the related records',
    },
  ])(
    'refuses $title and writes no predicate',
    async ({ memberSidePredicate, expectedMessage }) => {
      const universalIdentifiers = buildRoleUniversalIdentifiers();

      const { errors } = await syncApplication({
        manifest: buildManifest({
          workspace,
          universalIdentifiers,
          memberSidePredicate,
        }),
        inferDeletionFromMissingEntities: true,
        expectToFail: true,
        token: workspace.accessToken,
      });

      expect(JSON.stringify(errors)).toContain(expectedMessage);
      expect(await findPredicateRowsOfRole(universalIdentifiers)).toHaveLength(
        0,
      );
    },
    60000,
  );
});
