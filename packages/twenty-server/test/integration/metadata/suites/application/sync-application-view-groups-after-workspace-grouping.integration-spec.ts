import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { buildDefaultObjectManifest } from 'test/integration/metadata/suites/application/utils/build-default-object-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { findManyObjectMetadataWithIndexes } from 'test/integration/metadata/suites/object-metadata/utils/find-many-object-metadata-with-indexes.util';
import { findViewGroups } from 'test/integration/metadata/suites/view-group/utils/find-view-groups.util';
import { findViews } from 'test/integration/metadata/suites/view/utils/find-views.util';
import { updateOneView } from 'test/integration/metadata/suites/view/utils/update-one-view.util';
import { type ViewManifest } from 'twenty-shared/application';
import { FieldMetadataType } from 'twenty-shared/types';
import { v4 as uuidv4 } from 'uuid';

const TEST_APP_ID = uuidv4();
const TEST_ROLE_ID = uuidv4();
const STAGE_FIELD_ID = uuidv4();
const VIEW_ID = uuidv4();
const STAGE_VALUES = ['TO_RESEARCH', 'TO_CONTACT'];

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
      options: STAGE_VALUES.map((value, position) => ({
        id: uuidv4(),
        value,
        label: value,
        color: 'gray',
        position,
      })),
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

const findGroupValues = async (viewId: string) => {
  const { data } = await findViewGroups({
    viewId,
    gqlFields: 'id fieldValue',
    expectToFail: false,
  });

  return data.getViewGroups.map(({ fieldValue }) => fieldValue).sort();
};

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

  const groupViewByStage = async (): Promise<string> => {
    const objects = await findManyObjectMetadataWithIndexes({
      expectToFail: false,
    });
    const object = objects.find(
      ({ universalIdentifier }) =>
        universalIdentifier === prospectObject.universalIdentifier,
    );
    const stageField = object?.fieldsList.find(({ name }) => name === 'stage');

    const { data: viewsData } = await findViews({
      objectMetadataId: object?.id,
      expectToFail: false,
    });
    const viewId =
      viewsData.getViews.find(({ name }) => name === 'Prospects by stage')
        ?.id ?? '';

    await updateOneView({
      viewId,
      input: { id: viewId, mainGroupByFieldMetadataId: stageField?.id },
      expectToFail: false,
    });

    return viewId;
  };

  const manifestDeclaringGroups = buildManifest({
    mainGroupByFieldMetadataUniversalIdentifier: STAGE_FIELD_ID,
    groups: declaredGroups,
  });

  it('fails and leaves the view untouched when a declared value already has a group', async () => {
    const viewId = await groupViewByStage();
    const generatedGroupValues = ['', ...STAGE_VALUES].sort();

    expect(await findGroupValues(viewId)).toEqual(generatedGroupValues);

    const { errors } = await syncApplication({
      manifest: manifestDeclaringGroups,
      inferDeletionFromMissingEntities: false,
      expectToFail: true,
    });

    expect(JSON.stringify(errors)).toContain(
      'is not available as it is already used by view group',
    );
    expect(await findGroupValues(viewId)).toEqual(generatedGroupValues);
  }, 60000);

  it('succeeds once the workspace removed the grouping', async () => {
    const viewId = await groupViewByStage();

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
