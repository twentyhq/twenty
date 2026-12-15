import { Test } from '@nestjs/testing';
import { STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS } from 'twenty-shared/metadata';

import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { AddCallSummaryAndRecordingTabsCommand } from 'src/database/commands/upgrade-version-command/2-73/2-73-workspace-command-1797324330632-add-call-summary-and-recording-tabs.command';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { computeTwentyStandardApplicationAllFlatEntityMaps } from 'src/engine/workspace-manager/twenty-standard-application/utils/twenty-standard-application-all-flat-entity-maps.constant';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

jest.mock(
  'src/engine/workspace-manager/twenty-standard-application/utils/twenty-standard-application-all-flat-entity-maps.constant',
);

const computeTwentyStandardApplicationAllFlatEntityMapsMock =
  computeTwentyStandardApplicationAllFlatEntityMaps as jest.Mock;

const WORKSPACE_ID = '20202020-0000-0000-0000-000000000001';
const PAGE_LAYOUT_ID = '20202020-0000-0000-0000-000000000002';
const STANDARD_APPLICATION = {
  id: '20202020-0000-0000-0000-0000000000aa',
  universalIdentifier: '20202020-0000-0000-0000-0000000000bb',
};

const CALL_PAGE_LAYOUT =
  STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS.callRecordPage;
const HOME_TAB_UNIVERSAL_IDENTIFIER =
  CALL_PAGE_LAYOUT.tabs.home.universalIdentifier;
const TIMELINE_TAB_UNIVERSAL_IDENTIFIER =
  CALL_PAGE_LAYOUT.tabs.timeline.universalIdentifier;
const SUMMARY_TAB_UNIVERSAL_IDENTIFIER =
  CALL_PAGE_LAYOUT.tabs.summary.universalIdentifier;
const SUMMARY_WIDGET_UNIVERSAL_IDENTIFIER =
  CALL_PAGE_LAYOUT.tabs.summary.widgets.summary.universalIdentifier;
const RECORDING_TAB_UNIVERSAL_IDENTIFIER =
  CALL_PAGE_LAYOUT.tabs.recording.universalIdentifier;
const TRANSCRIPT_WIDGET_UNIVERSAL_IDENTIFIER =
  CALL_PAGE_LAYOUT.tabs.recording.widgets.transcript.universalIdentifier;

const buildByUniversalIdentifierMap = <
  TFlatEntity extends { universalIdentifier: string },
>(
  flatEntities: TFlatEntity[],
) => ({
  byUniversalIdentifier: Object.fromEntries(
    flatEntities.map((flatEntity) => [
      flatEntity.universalIdentifier,
      flatEntity,
    ]),
  ),
});

const buildPageLayoutTab = ({
  universalIdentifier,
  position,
  deletedAt = null,
}: {
  universalIdentifier: string;
  position: number;
  deletedAt?: string | null;
}) => ({
  universalIdentifier,
  pageLayoutId: PAGE_LAYOUT_ID,
  position,
  deletedAt,
});

describe('AddCallSummaryAndRecordingTabsCommand', () => {
  let command: AddCallSummaryAndRecordingTabsCommand;
  let getOrRecomputeMock: jest.Mock;
  let validateBuildAndRunWorkspaceMigrationMock: jest.Mock;

  beforeEach(async () => {
    jest.clearAllMocks();

    getOrRecomputeMock = jest.fn();
    validateBuildAndRunWorkspaceMigrationMock = jest
      .fn()
      .mockResolvedValue({ status: 'success' });

    computeTwentyStandardApplicationAllFlatEntityMapsMock.mockReturnValue({
      allFlatEntityMaps: {
        flatPageLayoutTabMaps: buildByUniversalIdentifierMap([
          {
            universalIdentifier: SUMMARY_TAB_UNIVERSAL_IDENTIFIER,
            position: 30,
          },
          {
            universalIdentifier: RECORDING_TAB_UNIVERSAL_IDENTIFIER,
            position: 40,
          },
        ]),
        flatPageLayoutWidgetMaps: buildByUniversalIdentifierMap([
          { universalIdentifier: SUMMARY_WIDGET_UNIVERSAL_IDENTIFIER },
          { universalIdentifier: TRANSCRIPT_WIDGET_UNIVERSAL_IDENTIFIER },
        ]),
      },
    });

    const module = await Test.createTestingModule({
      providers: [
        AddCallSummaryAndRecordingTabsCommand,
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
    command = module.get(AddCallSummaryAndRecordingTabsCommand);
  });

  const runOnWorkspace = (dryRun = false) =>
    command.runOnWorkspace({
      workspaceId: WORKSPACE_ID,
      options: { dryRun },
      index: 0,
      total: 1,
    });

  const mockWorkspaceCache = ({
    pageLayoutExists = true,
    tabs = [],
    widgets = [],
  }: {
    pageLayoutExists?: boolean;
    tabs?: ReturnType<typeof buildPageLayoutTab>[];
    widgets?: { universalIdentifier: string }[];
  }) => {
    getOrRecomputeMock.mockResolvedValue({
      flatPageLayoutMaps: buildByUniversalIdentifierMap(
        pageLayoutExists
          ? [
              {
                id: PAGE_LAYOUT_ID,
                universalIdentifier: CALL_PAGE_LAYOUT.universalIdentifier,
              },
            ]
          : [],
      ),
      flatPageLayoutTabMaps: buildByUniversalIdentifierMap(tabs),
      flatPageLayoutWidgetMaps: buildByUniversalIdentifierMap(widgets),
    });
  };

  const getCreatedFlatEntities = () => {
    const [payload] = validateBuildAndRunWorkspaceMigrationMock.mock.calls[0];

    return {
      tabs: payload.allFlatEntityOperationByMetadataName.pageLayoutTab
        .flatEntityToCreate,
      widgets:
        payload.allFlatEntityOperationByMetadataName.pageLayoutWidget
          .flatEntityToCreate,
    };
  };

  it('appends both tabs after the last existing tab', async () => {
    mockWorkspaceCache({
      tabs: [
        buildPageLayoutTab({
          universalIdentifier: HOME_TAB_UNIVERSAL_IDENTIFIER,
          position: 10,
        }),
        buildPageLayoutTab({
          universalIdentifier: TIMELINE_TAB_UNIVERSAL_IDENTIFIER,
          position: 55,
        }),
      ],
    });

    await runOnWorkspace();

    const { tabs, widgets } = getCreatedFlatEntities();

    expect(tabs).toEqual([
      expect.objectContaining({
        universalIdentifier: SUMMARY_TAB_UNIVERSAL_IDENTIFIER,
        position: 65,
      }),
      expect.objectContaining({
        universalIdentifier: RECORDING_TAB_UNIVERSAL_IDENTIFIER,
        position: 75,
      }),
    ]);
    expect(widgets).toEqual([
      expect.objectContaining({
        universalIdentifier: SUMMARY_WIDGET_UNIVERSAL_IDENTIFIER,
      }),
      expect.objectContaining({
        universalIdentifier: TRANSCRIPT_WIDGET_UNIVERSAL_IDENTIFIER,
      }),
    ]);
  });

  it('is idempotent when the tabs and widgets already exist', async () => {
    mockWorkspaceCache({
      tabs: [
        buildPageLayoutTab({
          universalIdentifier: SUMMARY_TAB_UNIVERSAL_IDENTIFIER,
          position: 30,
        }),
        buildPageLayoutTab({
          universalIdentifier: RECORDING_TAB_UNIVERSAL_IDENTIFIER,
          position: 40,
        }),
      ],
      widgets: [
        { universalIdentifier: SUMMARY_WIDGET_UNIVERSAL_IDENTIFIER },
        { universalIdentifier: TRANSCRIPT_WIDGET_UNIVERSAL_IDENTIFIER },
      ],
    });

    await runOnWorkspace();

    expect(validateBuildAndRunWorkspaceMigrationMock).not.toHaveBeenCalled();
  });

  it('does not write metadata in dry-run mode', async () => {
    mockWorkspaceCache({
      tabs: [
        buildPageLayoutTab({
          universalIdentifier: HOME_TAB_UNIVERSAL_IDENTIFIER,
          position: 10,
        }),
      ],
    });

    await runOnWorkspace(true);

    expect(validateBuildAndRunWorkspaceMigrationMock).not.toHaveBeenCalled();
  });

  it('skips workspaces without a Call page layout', async () => {
    mockWorkspaceCache({ pageLayoutExists: false });

    await runOnWorkspace();

    expect(validateBuildAndRunWorkspaceMigrationMock).not.toHaveBeenCalled();
  });
});
