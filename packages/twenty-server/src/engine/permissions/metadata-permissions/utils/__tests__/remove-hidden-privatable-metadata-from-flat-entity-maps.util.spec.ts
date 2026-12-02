import {
  buildAllFlatEntityMaps,
  fieldWidgetOn,
  PRIVATE_AGENT,
  PRIVATE_VIEW,
  PRIVATE_WORKFLOW,
  recordTableWidgetOn,
  ROLE_TARGET,
  SHARED_AGENT,
  SHARED_VIEW,
  viewNavigationMenuItem,
  WORKFLOW_VERSION,
} from 'src/engine/core-modules/application/application-manifest/utils/__tests__/private-metadata-flat-entities.test-util';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { getHiddenPrivatableUniversalIdentifiers } from 'src/engine/permissions/metadata-permissions/utils/get-hidden-privatable-universal-identifiers.util';
import { removeHiddenPrivatableMetadataFromFlatEntityMaps } from 'src/engine/permissions/metadata-permissions/utils/remove-hidden-privatable-metadata-from-flat-entity-maps.util';

const removeHiddenMetadata = ({
  applicationAllFlatEntityMaps,
  existingAllFlatEntityMaps = applicationAllFlatEntityMaps,
}: {
  applicationAllFlatEntityMaps: AllFlatEntityMaps;
  existingAllFlatEntityMaps?: AllFlatEntityMaps;
}) =>
  removeHiddenPrivatableMetadataFromFlatEntityMaps({
    flatEntityMaps: applicationAllFlatEntityMaps,
    hiddenPrivatableUniversalIdentifiers:
      getHiddenPrivatableUniversalIdentifiers({
        flatEntityMaps: existingAllFlatEntityMaps,
        authContext: null,
      }),
  });

describe('removeHiddenPrivatableMetadataFromFlatEntityMaps', () => {
  it('removes a private agent and its role assignment from every index', () => {
    const result = removeHiddenMetadata({
      applicationAllFlatEntityMaps: buildAllFlatEntityMaps({
        agents: [SHARED_AGENT, PRIVATE_AGENT],
        roleTargets: [
          {
            ...ROLE_TARGET,
            agentId: PRIVATE_AGENT.id,
            agentUniversalIdentifier: PRIVATE_AGENT.universalIdentifier,
          },
        ],
      }),
    });

    expect(Object.keys(result.flatAgentMaps.byUniversalIdentifier)).toEqual([
      SHARED_AGENT.universalIdentifier,
    ]);
    expect(result.flatAgentMaps.universalIdentifierById).toEqual({
      [SHARED_AGENT.id]: SHARED_AGENT.universalIdentifier,
    });
    expect(
      result.flatAgentMaps.universalIdentifiersByApplicationId[
        SHARED_AGENT.applicationId
      ],
    ).toEqual([SHARED_AGENT.universalIdentifier]);
    expect(result.flatRoleTargetMaps.byUniversalIdentifier).toEqual({});
  });

  it('removes a private view and its navigation item', () => {
    const result = removeHiddenMetadata({
      applicationAllFlatEntityMaps: buildAllFlatEntityMaps({
        views: [SHARED_VIEW, PRIVATE_VIEW],
        navigationMenuItems: [viewNavigationMenuItem(PRIVATE_VIEW)],
      }),
    });

    expect(Object.keys(result.flatViewMaps.byUniversalIdentifier)).toEqual([
      SHARED_VIEW.universalIdentifier,
    ]);
    expect(result.flatNavigationMenuItemMaps.byUniversalIdentifier).toEqual({});
  });

  it('treats a view made private through an override as private', () => {
    const result = removeHiddenMetadata({
      applicationAllFlatEntityMaps: buildAllFlatEntityMaps({
        views: [
          {
            ...SHARED_VIEW,
            overrides: {
              'workspace-custom-application-universal-identifier': {
                isPrivate: true,
              },
            },
          },
        ],
      }),
    });

    expect(result.flatViewMaps.byUniversalIdentifier).toEqual({});
  });

  it('removes an entity attached to a private view of another application', () => {
    const otherApplicationPrivateView = {
      ...PRIVATE_VIEW,
      applicationId: 'other-application-id',
      applicationUniversalIdentifier: 'other-application-universal-identifier',
    };

    const result = removeHiddenMetadata({
      applicationAllFlatEntityMaps: buildAllFlatEntityMaps({
        navigationMenuItems: [
          viewNavigationMenuItem(otherApplicationPrivateView),
        ],
      }),
      existingAllFlatEntityMaps: buildAllFlatEntityMaps({
        views: [otherApplicationPrivateView],
        navigationMenuItems: [
          viewNavigationMenuItem(otherApplicationPrivateView),
        ],
      }),
    });

    expect(result.flatNavigationMenuItemMaps.byUniversalIdentifier).toEqual({});
  });

  it.each([
    { widgetType: 'RECORD_TABLE', widgetOn: recordTableWidgetOn },
    { widgetType: 'FIELD', widgetOn: fieldWidgetOn },
  ])(
    'removes a $widgetType widget configured with a private view',
    ({ widgetOn }) => {
      const result = removeHiddenMetadata({
        applicationAllFlatEntityMaps: buildAllFlatEntityMaps({
          pageLayoutWidgets: [widgetOn(PRIVATE_VIEW)],
        }),
        existingAllFlatEntityMaps: buildAllFlatEntityMaps({
          views: [PRIVATE_VIEW],
        }),
      });

      expect(result.flatPageLayoutWidgetMaps.byUniversalIdentifier).toEqual({});
    },
  );

  it('removes a private workflow and its versions', () => {
    const result = removeHiddenMetadata({
      applicationAllFlatEntityMaps: buildAllFlatEntityMaps({
        workflows: [PRIVATE_WORKFLOW],
        workflowVersions: [WORKFLOW_VERSION],
      }),
    });

    expect(result.flatWorkflowMaps.byUniversalIdentifier).toEqual({});
    expect(result.flatWorkflowVersionMaps.byUniversalIdentifier).toEqual({});
  });

  it('returns the same maps when nothing is private', () => {
    const applicationAllFlatEntityMaps = buildAllFlatEntityMaps({
      agents: [SHARED_AGENT],
      views: [SHARED_VIEW],
      navigationMenuItems: [viewNavigationMenuItem(SHARED_VIEW)],
      pageLayoutWidgets: [
        recordTableWidgetOn(SHARED_VIEW),
        fieldWidgetOn(SHARED_VIEW),
      ],
    });

    expect(removeHiddenMetadata({ applicationAllFlatEntityMaps })).toBe(
      applicationAllFlatEntityMaps,
    );
  });
});
