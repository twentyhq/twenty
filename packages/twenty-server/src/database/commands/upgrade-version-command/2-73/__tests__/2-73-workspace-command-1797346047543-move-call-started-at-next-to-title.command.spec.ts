import { Test } from '@nestjs/testing';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { MoveCallStartedAtNextToTitleCommand } from 'src/database/commands/upgrade-version-command/2-73/2-73-workspace-command-1797346047543-move-call-started-at-next-to-title.command';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

const WORKSPACE_ID = '20202020-0000-0000-0000-000000000001';
const STANDARD_APPLICATION = {
  id: '20202020-0000-0000-0000-0000000000aa',
  universalIdentifier: '20202020-0000-0000-0000-0000000000bb',
};

const ALL_CALLS_VIEW = STANDARD_OBJECTS.call.views.allCalls;
const ALL_CALLS_VIEW_FIELDS = ALL_CALLS_VIEW.viewFields;

const POSITIONS_BEFORE_2_73 = {
  title: 0,
  direction: 1,
  status: 2,
  outcome: 3,
  startedAt: 4,
  endedAt: 5,
  callParticipants: 6,
  callTargets: 7,
};

describe('MoveCallStartedAtNextToTitleCommand', () => {
  let command: MoveCallStartedAtNextToTitleCommand;
  let getOrRecomputeMock: jest.Mock;
  let validateBuildAndRunWorkspaceMigrationMock: jest.Mock;

  beforeEach(async () => {
    getOrRecomputeMock = jest.fn();
    validateBuildAndRunWorkspaceMigrationMock = jest
      .fn()
      .mockResolvedValue({ status: 'success' });

    const module = await Test.createTestingModule({
      providers: [
        MoveCallStartedAtNextToTitleCommand,
        { provide: WorkspaceIteratorService, useValue: {} },
        {
          provide: ApplicationService,
          useValue: {
            findWorkspaceTwentyStandardAndCustomApplicationOrThrow: jest
              .fn()
              .mockResolvedValue({
                twentyStandardFlatApplication: STANDARD_APPLICATION,
              }),
          },
        },
        {
          provide: WorkspaceCacheService,
          useValue: { getOrRecompute: getOrRecomputeMock },
        },
        {
          provide: WorkspaceMigrationValidateBuildAndRunService,
          useValue: {
            validateBuildAndRunLegacyWorkspaceMigration:
              validateBuildAndRunWorkspaceMigrationMock,
          },
        },
      ],
    }).compile();
    command = module.get(MoveCallStartedAtNextToTitleCommand);
  });

  const runOnWorkspace = (dryRun = false) =>
    command.runOnWorkspace({
      workspaceId: WORKSPACE_ID,
      options: { dryRun },
      index: 0,
      total: 1,
    });

  const mockAllCallsView = (positions: Record<string, number> | null) => {
    const viewFields = Object.entries(positions ?? {}).map(
      ([fieldName, position]) => ({
        universalIdentifier:
          ALL_CALLS_VIEW_FIELDS[fieldName as keyof typeof ALL_CALLS_VIEW_FIELDS]
            .universalIdentifier,
        position,
      }),
    );

    getOrRecomputeMock.mockResolvedValue({
      flatViewMaps: {
        byUniversalIdentifier:
          positions === null
            ? {}
            : {
                [ALL_CALLS_VIEW.universalIdentifier]: {
                  universalIdentifier: ALL_CALLS_VIEW.universalIdentifier,
                  viewFieldUniversalIdentifiers: viewFields.map(
                    ({ universalIdentifier }) => universalIdentifier,
                  ),
                },
              },
      },
      flatViewFieldMaps: {
        byUniversalIdentifier: Object.fromEntries(
          viewFields.map((viewField) => [
            viewField.universalIdentifier,
            viewField,
          ]),
        ),
      },
    });
  };

  const getUpdatedPositions = () =>
    Object.fromEntries(
      validateBuildAndRunWorkspaceMigrationMock.mock.calls.flatMap(
        ([payload]) =>
          payload.allFlatEntityOperationByMetadataName.viewField.flatEntityToUpdate.map(
            ({
              universalIdentifier,
              position,
            }: {
              universalIdentifier: string;
              position: number;
            }) => [universalIdentifier, position],
          ),
      ),
    );

  it('moves Started at right after the title', async () => {
    mockAllCallsView(POSITIONS_BEFORE_2_73);

    await runOnWorkspace();

    expect(getUpdatedPositions()).toEqual({
      [ALL_CALLS_VIEW_FIELDS.startedAt.universalIdentifier]: 1,
      [ALL_CALLS_VIEW_FIELDS.direction.universalIdentifier]: 2,
      [ALL_CALLS_VIEW_FIELDS.status.universalIdentifier]: 3,
      [ALL_CALLS_VIEW_FIELDS.outcome.universalIdentifier]: 4,
    });
  });

  it('leaves a view already in the new order alone', async () => {
    mockAllCallsView({
      ...POSITIONS_BEFORE_2_73,
      startedAt: 1,
      direction: 2,
      status: 3,
      outcome: 4,
    });

    await runOnWorkspace();

    expect(validateBuildAndRunWorkspaceMigrationMock).not.toHaveBeenCalled();
  });

  it('does not write metadata in dry-run mode', async () => {
    mockAllCallsView(POSITIONS_BEFORE_2_73);

    await runOnWorkspace(true);

    expect(validateBuildAndRunWorkspaceMigrationMock).not.toHaveBeenCalled();
  });

  it('skips workspaces without the all calls view', async () => {
    mockAllCallsView(null);

    await runOnWorkspace();

    expect(validateBuildAndRunWorkspaceMigrationMock).not.toHaveBeenCalled();
  });
});
