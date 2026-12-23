import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { buildDefaultObjectManifest } from 'test/integration/metadata/suites/application/utils/build-default-object-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { findManyObjectMetadataWithIndexes } from 'test/integration/metadata/suites/object-metadata/utils/find-many-object-metadata-with-indexes.util';
import { findViewGroups } from 'test/integration/metadata/suites/view-group/utils/find-view-groups.util';
import { findViews } from 'test/integration/metadata/suites/view/utils/find-views.util';
import { updateOneViewGroup } from 'test/integration/metadata/suites/view-group/utils/update-one-view-group.util';
import { updateOneView } from 'test/integration/metadata/suites/view/utils/update-one-view.util';
import { type ViewManifest } from 'twenty-shared/application';
import { FieldMetadataType } from 'twenty-shared/types';
import { v4 as uuidv4 } from 'uuid';

const TEST_APP_ID = uuidv4();
const TEST_ROLE_ID = uuidv4();
const STAGE_FIELD_ID = uuidv4();
const VIEW_ID = uuidv4();
const PRIORITY_FIELD_ID = uuidv4();
const STAGE_VALUES = ['TO_RESEARCH', 'TO_CONTACT'];
const PRIORITY_VALUES = ['TO_RESEARCH', 'URGENT'];

const buildSelectOptions = (values: string[]) =>
  values.map((value, position) => ({
    id: uuidv4(),
    value,
    label: value,
    color: 'gray' as const,
    position,
  }));

const prospectObject = buildDefaultObjectManifest({
  applicationUniversalIdentifier: TEST_APP_ID,
  nameSingular: 'groupedProspect',
  namePlural: 'groupedProspects',
  labelSingular: 'Grouped Prospect',
  labelPlural: 'Grouped Prospects',
  description: 'A prospect grouped by stage',
  additionalFields: [
    {
      universalIdentifier: STAGE_FIELD_ID,
      type: FieldMetadataType.SELECT,
      name: 'stage',
      label: 'Stage',
      options: buildSelectOptions(STAGE_VALUES),
    },
    {
      universalIdentifier: PRIORITY_FIELD_ID,
      type: FieldMetadataType.SELECT,
      name: 'priority',
      label: 'Priority',
      options: buildSelectOptions(PRIORITY_VALUES),
    },
  ],
});

const declaredGroups = STAGE_VALUES.map((fieldValue, position) => ({
  universalIdentifier: uuidv4(),
  fieldValue,
  position,
  isVisible: true,
}));

const buildManifest = (viewOverrides?: Partial<ViewManifest>) =>
  buildBaseManifest({
    appId: TEST_APP_ID,
    roleId: TEST_ROLE_ID,
    overrides: {
      objects: [prospectObject],
      views: [
        {
          universalIdentifier: VIEW_ID,
          name: 'Prospects by stage',
          objectUniversalIdentifier: prospectObject.universalIdentifier,
          ...viewOverrides,
        },
      ],
    },
  });

const findGroups = async (viewId: string) => {
  const { data } = await findViewGroups({
    viewId,
    gqlFields: 'id fieldValue isVisible position',
    expectToFail: false,
  });

  return data.getViewGroups;
};

const findGroupValues = async (viewId: string) =>
  (await findGroups(viewId)).map(({ fieldValue }) => fieldValue).sort();

describe('Manifest sync - view groups declared after the workspace grouped the view', () => {
  beforeEach(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: TEST_APP_ID,
      name: 'View Groups Test Application',
      description: 'App for testing view group conflicts on sync',
      sourcePath: 'view-groups-manifest-sync',
    });

    await syncApplication({ manifest: buildManifest(), expectToFail: false });
  }, 60000);

  afterEach(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: TEST_APP_ID,
    });
  });

  const groupViewBy = async (
    fieldName: 'stage' | 'priority',
  ): Promise<string> => {
    const objects = await findManyObjectMetadataWithIndexes({
      expectToFail: false,
    });
    const object = objects.find(
      ({ universalIdentifier }) =>
        universalIdentifier === prospectObject.universalIdentifier,
    );
    const groupByField = object?.fieldsList.find(
      ({ name }) => name === fieldName,
    );

    const { data: viewsData } = await findViews({
      objectMetadataId: object?.id,
      expectToFail: false,
    });
    const viewId =
      viewsData.getViews.find(({ name }) => name === 'Prospects by stage')
        ?.id ?? '';

    await updateOneView({
      viewId,
      input: {
        id: viewId,
        mainGroupByFieldMetadataId: groupByField?.id ?? null,
      },
      expectToFail: false,
    });

    return viewId;
  };

  const manifestDeclaringGroups = buildManifest({
    mainGroupByFieldMetadataUniversalIdentifier: STAGE_FIELD_ID,
    groups: declaredGroups,
  });

  it('takes over the groups the workspace has for the declared values, keeping their position and visibility', async () => {
    const viewId = await groupViewBy('stage');

    expect(await findGroupValues(viewId)).toEqual(
      ['', ...STAGE_VALUES].sort(),
    );

    const toContactGroup = (await findGroups(viewId)).find(
      ({ fieldValue }) => fieldValue === 'TO_CONTACT',
    );

    await updateOneViewGroup({
      input: {
        id: toContactGroup?.id ?? '',
        update: { isVisible: false, position: 7 },
      },
      expectToFail: false,
    });

    const { errors } = await syncApplication({
      manifest: manifestDeclaringGroups,
      inferDeletionFromMissingEntities: false,
      expectToFail: false,
    });

    expect(errors).toBeUndefined();

    const groups = await findGroups(viewId);

    expect(groups.map(({ fieldValue }) => fieldValue).sort()).toEqual(
      ['', ...STAGE_VALUES].sort(),
    );
    expect(
      groups.find(({ fieldValue }) => fieldValue === 'TO_CONTACT'),
    ).toMatchObject({ isVisible: false, position: 7 });
    expect(
      groups.find(({ fieldValue }) => fieldValue === 'TO_RESEARCH'),
    ).toMatchObject({ isVisible: true, position: 0 });
    expect(
      groups.find(({ fieldValue }) => fieldValue === 'TO_CONTACT')?.id,
    ).not.toBe(toContactGroup?.id);
  }, 60000);

  it('keeps the taken over customization on the next sync', async () => {
    const viewId = await groupViewBy('stage');
    const toContactGroup = (await findGroups(viewId)).find(
      ({ fieldValue }) => fieldValue === 'TO_CONTACT',
    );

    await updateOneViewGroup({
      input: { id: toContactGroup?.id ?? '', update: { isVisible: false } },
      expectToFail: false,
    });

    await syncApplication({
      manifest: manifestDeclaringGroups,
      inferDeletionFromMissingEntities: false,
      expectToFail: false,
    });
    await syncApplication({
      manifest: manifestDeclaringGroups,
      inferDeletionFromMissingEntities: false,
      expectToFail: false,
    });

    expect(
      (await findGroups(viewId)).find(
        ({ fieldValue }) => fieldValue === 'TO_CONTACT',
      ),
    ).toMatchObject({ isVisible: false });
  }, 60000);

  it('lets the workspace regroup by a field sharing a value, and back', async () => {
    await syncApplication({
      manifest: manifestDeclaringGroups,
      inferDeletionFromMissingEntities: false,
      expectToFail: false,
    });

    const viewId = await groupViewBy('priority');

    expect(await findGroupValues(viewId)).toEqual(
      ['', ...PRIORITY_VALUES].sort(),
    );

    await groupViewBy('stage');

    expect(await findGroupValues(viewId)).toEqual(
      ['', ...STAGE_VALUES].sort(),
    );
  }, 60000);

  it('succeeds once the workspace removed the grouping', async () => {
    const viewId = await groupViewBy('stage');

    await updateOneView({
      viewId,
      input: { id: viewId, mainGroupByFieldMetadataId: null },
      expectToFail: false,
    });

    const { errors } = await syncApplication({
      manifest: manifestDeclaringGroups,
      inferDeletionFromMissingEntities: false,
      expectToFail: false,
    });

    expect(errors).toBeUndefined();
    expect(await findGroupValues(viewId)).toEqual([...STAGE_VALUES].sort());
  }, 60000);
});
