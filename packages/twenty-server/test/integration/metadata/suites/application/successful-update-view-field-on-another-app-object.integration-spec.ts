import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { buildDefaultObjectManifest } from 'test/integration/metadata/suites/application/utils/build-default-object-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { findManyObjectMetadataWithIndexes } from 'test/integration/metadata/suites/object-metadata/utils/find-many-object-metadata-with-indexes.util';
import { findViewFields } from 'test/integration/metadata/suites/view-field/utils/find-view-fields.util';
import { updateOneViewField } from 'test/integration/metadata/suites/view-field/utils/update-one-view-field.util';
import { findViews } from 'test/integration/metadata/suites/view/utils/find-views.util';
import { FieldMetadataType, ViewType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { v4 as uuidv4 } from 'uuid';

const APP_A_ID = uuidv4();
const APP_A_ROLE_ID = uuidv4();
const APP_A_REFERENCE_FIELD_ID = uuidv4();

const APP_B_ID = uuidv4();
const APP_B_ROLE_ID = uuidv4();
const APP_B_STAGE_FIELD_ID = uuidv4();
const APP_B_VIEW_ID = uuidv4();
const APP_B_STAGE_VIEW_FIELD_ID = uuidv4();
const APP_B_REFERENCE_VIEW_FIELD_ID = uuidv4();

const APP_B_VIEW_NAME = 'App B Orders';

const ORDER_OBJECT = buildDefaultObjectManifest({
  applicationUniversalIdentifier: APP_A_ID,
  nameSingular: 'crossAppOrder',
  namePlural: 'crossAppOrders',
  labelSingular: 'Cross App Order',
  labelPlural: 'Cross App Orders',
  additionalFields: [
    {
      universalIdentifier: APP_A_REFERENCE_FIELD_ID,
      type: FieldMetadataType.TEXT,
      name: 'reference',
      label: 'Reference',
    },
  ],
});

const findAppBViewFieldIds = async () => {
  const objects = await findManyObjectMetadataWithIndexes({
    expectToFail: false,
  });

  const orderObject = objects.find(
    (objectMetadata) =>
      objectMetadata.universalIdentifier === ORDER_OBJECT.universalIdentifier,
  );

  const stageField = orderObject?.fieldsList.find(
    (field) => field.name === 'stage',
  );
  const referenceField = orderObject?.fieldsList.find(
    (field) => field.name === 'reference',
  );

  const { data: viewsData } = await findViews({
    objectMetadataId: orderObject?.id,
    expectToFail: false,
  });

  const appBView = viewsData?.getViews.find(
    (view) => view.name === APP_B_VIEW_NAME,
  );

  const { data: viewFieldsData } = await findViewFields({
    viewId: appBView?.id ?? '',
    expectToFail: false,
  });

  const viewFields = viewFieldsData?.getViewFields ?? [];

  return {
    stageViewFieldId: viewFields.find(
      (viewField) => viewField.fieldMetadataId === stageField?.id,
    )?.id,
    referenceViewFieldId: viewFields.find(
      (viewField) => viewField.fieldMetadataId === referenceField?.id,
    )?.id,
  };
};

describe('Update view field whose view and field belong to another app than the view object', () => {
  let stageViewFieldId: string;
  let referenceViewFieldId: string;

  beforeAll(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: APP_A_ID,
      name: 'App A',
      description: 'App owning the order object',
      sourcePath: 'test-update-view-field-cross-app-object-app-a',
    });

    await setupApplicationForSync({
      applicationUniversalIdentifier: APP_B_ID,
      name: 'App B',
      description: 'App extending the order object with a field and a view',
      sourcePath: 'test-update-view-field-cross-app-object-app-b',
    });

    await syncApplication({
      manifest: buildBaseManifest({
        appId: APP_A_ID,
        roleId: APP_A_ROLE_ID,
        overrides: {
          roles: [
            {
              universalIdentifier: APP_A_ROLE_ID,
              label: 'App A Order Role',
              description: 'Role owned by App A',
            },
          ],
          objects: [ORDER_OBJECT],
        },
      }),
      expectToFail: false,
    });

    await syncApplication({
      manifest: buildBaseManifest({
        appId: APP_B_ID,
        roleId: APP_B_ROLE_ID,
        overrides: {
          roles: [
            {
              universalIdentifier: APP_B_ROLE_ID,
              label: 'App B Order Role',
              description: 'Role owned by App B',
            },
          ],
          fields: [
            {
              universalIdentifier: APP_B_STAGE_FIELD_ID,
              type: FieldMetadataType.TEXT,
              name: 'stage',
              label: 'Stage',
              objectUniversalIdentifier: ORDER_OBJECT.universalIdentifier,
            },
          ],
          views: [
            {
              universalIdentifier: APP_B_VIEW_ID,
              name: APP_B_VIEW_NAME,
              objectUniversalIdentifier: ORDER_OBJECT.universalIdentifier,
              type: ViewType.TABLE,
              icon: 'IconTable',
              fields: [
                {
                  universalIdentifier: APP_B_REFERENCE_VIEW_FIELD_ID,
                  fieldMetadataUniversalIdentifier: APP_A_REFERENCE_FIELD_ID,
                  position: 0,
                },
                {
                  universalIdentifier: APP_B_STAGE_VIEW_FIELD_ID,
                  fieldMetadataUniversalIdentifier: APP_B_STAGE_FIELD_ID,
                  position: 1,
                },
              ],
            },
          ],
        },
      }),
      expectToFail: false,
    });

    const viewFieldIds = await findAppBViewFieldIds();

    if (
      !isDefined(viewFieldIds.stageViewFieldId) ||
      !isDefined(viewFieldIds.referenceViewFieldId)
    ) {
      throw new Error('App B view fields were not created by the sync');
    }

    stageViewFieldId = viewFieldIds.stageViewFieldId;
    referenceViewFieldId = viewFieldIds.referenceViewFieldId;
  }, 120000);

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APP_B_ID,
    });
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APP_A_ID,
    });
  });

  it('resizes a column whose field belongs to the view object app', async () => {
    const { data, errors } = await updateOneViewField({
      input: { id: referenceViewFieldId, update: { size: 220 } },
      expectToFail: false,
    });

    expect(errors).toBeUndefined();
    expect(data?.updateViewField.size).toBe(220);
  });

  it('resizes a column whose field belongs to the view app rather than the view object app', async () => {
    const { data, errors } = await updateOneViewField({
      input: { id: stageViewFieldId, update: { size: 240 } },
      expectToFail: false,
    });

    expect(errors).toBeUndefined();
    expect(data?.updateViewField.size).toBe(240);
  });
});
