import { v4 } from 'uuid';

import { validateViewGroupFieldValueAvailabilityCrossEntity } from 'src/engine/metadata-modules/flat-view-group/validators/utils/validate-view-group-field-value-availability-cross-entity.util';

const VIEW_UNIVERSAL_IDENTIFIER = v4();

const APPLICATION_UNIVERSAL_IDENTIFIER = v4();

type ViewGroup = {
  universalIdentifier: string;
  viewUniversalIdentifier: string;
  fieldValue: string;
  isActive: boolean;
  overrides: Record<string, { isActive?: boolean }> | null;
  applicationUniversalIdentifier: string;
};

const buildViewGroup = (fieldValue: string): ViewGroup => ({
  universalIdentifier: v4(),
  viewUniversalIdentifier: VIEW_UNIVERSAL_IDENTIFIER,
  fieldValue,
  isActive: true,
  overrides: null,
  applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
});

const deactivate = (viewGroup: ViewGroup): ViewGroup => ({
  ...viewGroup,
  overrides: { [v4()]: { isActive: false } },
});

const toResearch = buildViewGroup('TO_RESEARCH');
const toContact = buildViewGroup('TO_CONTACT');

const buildMaps = (viewGroups: ViewGroup[]) => ({
  byUniversalIdentifier: Object.fromEntries(
    viewGroups.map((viewGroup) => [viewGroup.universalIdentifier, viewGroup]),
  ),
});

const validate = ({
  workspace,
  final,
  created = [],
  updated = [],
  deleted = [],
}: {
  workspace: ViewGroup[];
  final: ViewGroup[];
  created?: ViewGroup[];
  updated?: { viewGroup: ViewGroup; update: object }[];
  deleted?: ViewGroup[];
}) =>
  validateViewGroupFieldValueAvailabilityCrossEntity({
    workspaceFlatViewGroupMaps: buildMaps(workspace),
    optimisticUniversalFlatMaps: { flatViewGroupMaps: buildMaps(final) },
    orchestratorActionsReport: {
      viewGroup: {
        create: created.map((viewGroup) => ({ flatEntities: [viewGroup] })),
        update: updated.map(({ viewGroup, update }) => ({
          universalIdentifier: viewGroup.universalIdentifier,
          update,
        })),
        delete: deleted.map(({ universalIdentifier }) => ({
          universalIdentifier,
        })),
      },
    },
  }).viewGroup;

describe('validateViewGroupFieldValueAvailabilityCrossEntity', () => {
  it('accepts a group for a value the view does not have yet', () => {
    expect(
      validate({
        workspace: [toResearch],
        final: [toResearch, toContact],
        created: [toContact],
      }),
    ).toEqual([]);
  });

  it('refuses a value taken by a group the app build does not hold', () => {
    const declared = buildViewGroup('TO_RESEARCH');
    const failures = validate({
      workspace: [toResearch],
      final: [declared],
      created: [declared],
    });

    expect(failures).toHaveLength(1);
    expect(failures[0].type).toBe('create');
    expect(failures[0].errors[0].message).toContain(
      toResearch.universalIdentifier,
    );
  });

  it('accepts the value of a group deleted by the same migration', () => {
    const declared = buildViewGroup('TO_RESEARCH');

    expect(
      validate({
        workspace: [toResearch],
        final: [declared],
        created: [declared],
        deleted: [toResearch],
      }),
    ).toEqual([]);
  });

  it('refuses moving a group to a value that is already taken', () => {
    const moved = { ...toContact, fieldValue: 'TO_RESEARCH' };
    const failures = validate({
      workspace: [toResearch, toContact],
      final: [toResearch, moved],
      updated: [{ viewGroup: moved, update: { fieldValue: 'TO_RESEARCH' } }],
    });

    expect(failures).toHaveLength(1);
    expect(failures[0].type).toBe('update');
  });

  it('accepts two groups swapping their values', () => {
    const swapped = [
      { ...toResearch, fieldValue: 'TO_CONTACT' },
      { ...toContact, fieldValue: 'TO_RESEARCH' },
    ];

    expect(
      validate({
        workspace: [toResearch, toContact],
        final: swapped,
        updated: swapped.map((viewGroup) => ({
          viewGroup,
          update: { fieldValue: viewGroup.fieldValue },
        })),
      }),
    ).toEqual([]);
  });

  it('accepts a value held by an inactive group, as after regrouping by another field', () => {
    const inactiveToResearch = deactivate(toResearch);
    const created = buildViewGroup('TO_RESEARCH');

    expect(
      validate({
        workspace: [inactiveToResearch],
        final: [inactiveToResearch, created],
        created: [created],
      }),
    ).toEqual([]);
  });

  it('refuses reactivating a group whose value is taken', () => {
    const inactiveToResearch = deactivate(toResearch);
    const reactivated = { ...toResearch, overrides: null };
    const duplicate = buildViewGroup('TO_RESEARCH');

    const failures = validate({
      workspace: [inactiveToResearch, duplicate],
      final: [reactivated, duplicate],
      updated: [{ viewGroup: reactivated, update: { overrides: null } }],
    });

    expect(failures).toHaveLength(1);
    expect(failures[0].type).toBe('update');
  });

  it('keeps accepting a reorder on a view that already has duplicates', () => {
    const duplicate = buildViewGroup('TO_RESEARCH');

    expect(
      validate({
        workspace: [toResearch, duplicate],
        final: [toResearch, duplicate],
        updated: [{ viewGroup: duplicate, update: { position: 3 } }],
      }),
    ).toEqual([]);
  });
});
