import { type AllMetadataName } from 'twenty-shared/metadata';

import { type RawAuthContext } from 'src/engine/core-modules/auth/types/raw-auth-context.type';
import { buildApiKeyAuthContext } from 'src/engine/core-modules/auth/utils/build-api-key-auth-context.util';
import { buildSystemAuthContext } from 'src/engine/core-modules/auth/utils/build-system-auth-context.util';
import { buildUserAuthContext } from 'src/engine/core-modules/auth/utils/build-user-auth-context.util';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type AllFlatEntityOperationRecordByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { type WorkspaceMigrationActionType } from 'src/engine/metadata-modules/flat-entity/types/metadata-workspace-migration-action.type';
import { PRIVATABLE_ENTITY_NOT_FOUND_CODE } from 'src/engine/permissions/metadata-permissions/constants/privatable-entity-not-found-code.constant';
import { getHiddenPrivatableEntityReferenceFailures } from 'src/engine/permissions/metadata-permissions/utils/get-hidden-privatable-entity-reference-failures.util';

const CREATOR_USER_WORKSPACE_ID = 'creator-user-workspace';
const OTHER_USER_WORKSPACE_ID = 'other-user-workspace';

const PRIVATE_VIEW_UNIVERSAL_IDENTIFIER = 'private-view';
const SHARED_VIEW_UNIVERSAL_IDENTIFIER = 'shared-view';
const PRIVATE_WORKFLOW_UNIVERSAL_IDENTIFIER = 'private-workflow';

const workspace = { id: 'workspace-1' } as NonNullable<
  RawAuthContext['workspace']
>;

const buildMemberAuthContext = (userWorkspaceId: string) =>
  buildUserAuthContext({
    workspace,
    userWorkspaceId,
    user: { id: 'user-1' } as NonNullable<RawAuthContext['user']>,
    workspaceMemberId: 'workspace-member-1',
    workspaceMember: { id: 'workspace-member-1' } as NonNullable<
      RawAuthContext['workspaceMember']
    >,
    userSessionVariant: 'standard',
  });

const buildPrivatableEntity = ({
  universalIdentifier,
  isPrivate,
}: {
  universalIdentifier: string;
  isPrivate: boolean;
}) => ({
  universalIdentifier,
  isPrivate,
  createdByUserWorkspaceId: CREATOR_USER_WORKSPACE_ID,
});

const ALL_FLAT_ENTITY_MAPS = {
  flatViewMaps: {
    byUniversalIdentifier: {
      [PRIVATE_VIEW_UNIVERSAL_IDENTIFIER]: buildPrivatableEntity({
        universalIdentifier: PRIVATE_VIEW_UNIVERSAL_IDENTIFIER,
        isPrivate: true,
      }),
      [SHARED_VIEW_UNIVERSAL_IDENTIFIER]: buildPrivatableEntity({
        universalIdentifier: SHARED_VIEW_UNIVERSAL_IDENTIFIER,
        isPrivate: false,
      }),
    },
  },
  flatWorkflowMaps: {
    byUniversalIdentifier: {
      [PRIVATE_WORKFLOW_UNIVERSAL_IDENTIFIER]: buildPrivatableEntity({
        universalIdentifier: PRIVATE_WORKFLOW_UNIVERSAL_IDENTIFIER,
        isPrivate: true,
      }),
    },
  },
} as unknown as Partial<AllFlatEntityMaps>;

const OPERATION_RECORD_KEY_BY_ACTION_TYPE = {
  create: 'flatEntityToCreate',
  update: 'flatEntityToUpdate',
  delete: 'flatEntityToDelete',
} as const;

const buildOperationRecord = ({
  metadataName,
  type,
  entity,
}: {
  metadataName: AllMetadataName;
  type: WorkspaceMigrationActionType;
  entity: { universalIdentifier: string } & Record<string, unknown>;
}) =>
  ({
    [metadataName]: {
      flatEntityToCreate: {},
      flatEntityToUpdate: {},
      flatEntityToDelete: {},
      [OPERATION_RECORD_KEY_BY_ACTION_TYPE[type]]: {
        [entity.universalIdentifier]: entity,
      },
    },
  }) as unknown as AllFlatEntityOperationRecordByMetadataName;

const buildViewSortOnView = (viewUniversalIdentifier: string) => ({
  universalIdentifier: 'view-sort-1',
  viewUniversalIdentifier,
});

describe('getHiddenPrivatableEntityReferenceFailures', () => {
  it.each(['create', 'update', 'delete'] as const)(
    'refuses to %s a child of a private view the caller does not see',
    (type) => {
      expect(
        getHiddenPrivatableEntityReferenceFailures({
          allFlatEntityOperationRecordByMetadataName: buildOperationRecord({
            metadataName: 'viewSort',
            type,
            entity: buildViewSortOnView(PRIVATE_VIEW_UNIVERSAL_IDENTIFIER),
          }),
          allFlatEntityMaps: ALL_FLAT_ENTITY_MAPS,
          authContext: buildMemberAuthContext(OTHER_USER_WORKSPACE_ID),
        }),
      ).toEqual([
        expect.objectContaining({
          type,
          metadataName: 'viewSort',
          errors: [
            expect.objectContaining({ code: PRIVATABLE_ENTITY_NOT_FOUND_CODE }),
          ],
          flatEntityMinimalInformation: { universalIdentifier: 'view-sort-1' },
        }),
      ]);
    },
  );

  it.each(['update', 'delete'] as const)(
    'refuses to %s a private view the caller does not see',
    (type) => {
      expect(
        getHiddenPrivatableEntityReferenceFailures({
          allFlatEntityOperationRecordByMetadataName: buildOperationRecord({
            metadataName: 'view',
            type,
            entity: buildPrivatableEntity({
              universalIdentifier: PRIVATE_VIEW_UNIVERSAL_IDENTIFIER,
              isPrivate: true,
            }),
          }),
          allFlatEntityMaps: ALL_FLAT_ENTITY_MAPS,
          authContext: buildMemberAuthContext(OTHER_USER_WORKSPACE_ID),
        }),
      ).toHaveLength(1);
    },
  );

  it('refuses API keys on a private view', () => {
    expect(
      getHiddenPrivatableEntityReferenceFailures({
        allFlatEntityOperationRecordByMetadataName: buildOperationRecord({
          metadataName: 'viewSort',
          type: 'update',
          entity: buildViewSortOnView(PRIVATE_VIEW_UNIVERSAL_IDENTIFIER),
        }),
        allFlatEntityMaps: ALL_FLAT_ENTITY_MAPS,
        authContext: buildApiKeyAuthContext({
          workspace,
          apiKey: { id: 'api-key-1' } as NonNullable<RawAuthContext['apiKey']>,
        }),
      }),
    ).toHaveLength(1);
  });

  it.each([
    {
      caller: 'the creator on their private view',
      viewUniversalIdentifier: PRIVATE_VIEW_UNIVERSAL_IDENTIFIER,
      authContext: buildMemberAuthContext(CREATOR_USER_WORKSPACE_ID),
    },
    {
      caller: 'another member on a shared view',
      viewUniversalIdentifier: SHARED_VIEW_UNIVERSAL_IDENTIFIER,
      authContext: buildMemberAuthContext(OTHER_USER_WORKSPACE_ID),
    },
    {
      caller: 'another member on a view created in the same request',
      viewUniversalIdentifier: 'view-created-in-the-same-request',
      authContext: buildMemberAuthContext(OTHER_USER_WORKSPACE_ID),
    },
    {
      caller: 'the system',
      viewUniversalIdentifier: PRIVATE_VIEW_UNIVERSAL_IDENTIFIER,
      authContext: buildSystemAuthContext({ workspace }),
    },
    {
      caller: 'a caller that passes no auth context',
      viewUniversalIdentifier: PRIVATE_VIEW_UNIVERSAL_IDENTIFIER,
      authContext: undefined,
    },
  ])('accepts $caller', ({ viewUniversalIdentifier, authContext }) => {
    expect(
      getHiddenPrivatableEntityReferenceFailures({
        allFlatEntityOperationRecordByMetadataName: buildOperationRecord({
          metadataName: 'viewSort',
          type: 'update',
          entity: buildViewSortOnView(viewUniversalIdentifier),
        }),
        allFlatEntityMaps: ALL_FLAT_ENTITY_MAPS,
        authContext,
      }),
    ).toEqual([]);
  });

  it('leaves shareable parents to the sharing check', () => {
    expect(
      getHiddenPrivatableEntityReferenceFailures({
        allFlatEntityOperationRecordByMetadataName: buildOperationRecord({
          metadataName: 'workflowVersion',
          type: 'update',
          entity: {
            universalIdentifier: 'workflow-version-1',
            coreWorkflowUniversalIdentifier:
              PRIVATE_WORKFLOW_UNIVERSAL_IDENTIFIER,
          },
        }),
        allFlatEntityMaps: ALL_FLAT_ENTITY_MAPS,
        authContext: buildMemberAuthContext(OTHER_USER_WORKSPACE_ID),
      }),
    ).toEqual([]);
  });
});
