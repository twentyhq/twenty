import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { buildDefaultObjectManifest } from 'test/integration/metadata/suites/application/utils/build-default-object-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { uninstallApplication } from 'test/integration/metadata/suites/application/utils/uninstall-application.util';
import { findManyObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/find-many-object-metadata.util';
import { findPageLayoutTabs } from 'test/integration/metadata/suites/page-layout-tab/utils/find-page-layout-tabs.util';
import { updateOnePageLayoutTab } from 'test/integration/metadata/suites/page-layout-tab/utils/update-one-page-layout-tab.util';
import { findPageLayouts } from 'test/integration/metadata/suites/page-layout/utils/find-page-layouts.util';
import {
  type FieldManifest,
  type ObjectManifest,
} from 'twenty-shared/application';
import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import {
  FieldMetadataType,
  PageLayoutType,
  RelationOnDeleteAction,
  RelationType,
} from 'twenty-shared/types';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';
import { v4 as uuidv4 } from 'uuid';

const APP_ID = uuidv4();
const APP_ROLE_ID = uuidv4();
const CONTRACT_OBJECT_ID = uuidv4();
const CONTRACT_COMPANY_FIELD_ID = uuidv4();
const COMPANY_CONTRACTS_FIELD_ID = uuidv4();
const COMPANY_TIER_FIELD_ID = uuidv4();

const CONTRACT_COMPANY_FIELD: ObjectManifest['fields'][number] = {
  universalIdentifier: CONTRACT_COMPANY_FIELD_ID,
  type: FieldMetadataType.RELATION,
  name: 'company',
  label: 'Company',
  relationTargetFieldMetadataUniversalIdentifier: COMPANY_CONTRACTS_FIELD_ID,
  relationTargetObjectMetadataUniversalIdentifier:
    STANDARD_OBJECTS.company.universalIdentifier,
  universalSettings: {
    relationType: RelationType.MANY_TO_ONE,
    joinColumnName: 'companyId',
    onDelete: RelationOnDeleteAction.SET_NULL,
  },
};

const COMPANY_CONTRACTS_FIELD: FieldManifest = {
  universalIdentifier: COMPANY_CONTRACTS_FIELD_ID,
  type: FieldMetadataType.RELATION,
  name: 'tabRuleContracts',
  label: 'Tab rule contracts',
  objectUniversalIdentifier: STANDARD_OBJECTS.company.universalIdentifier,
  relationTargetFieldMetadataUniversalIdentifier: CONTRACT_COMPANY_FIELD_ID,
  relationTargetObjectMetadataUniversalIdentifier: CONTRACT_OBJECT_ID,
  universalSettings: {
    relationType: RelationType.ONE_TO_MANY,
  },
};

const COMPANY_TIER_FIELD: FieldManifest = {
  universalIdentifier: COMPANY_TIER_FIELD_ID,
  type: FieldMetadataType.NUMBER,
  name: 'tabRuleTier',
  label: 'Tab rule tier',
  icon: 'IconNumber',
  objectUniversalIdentifier: STANDARD_OBJECTS.company.universalIdentifier,
};

const RULE_READING_COMPANY_TIER: ConditionalEvaluationNode = {
  type: 'COMPARISON',
  operator: 'EQUAL',
  left: {
    type: 'FIELD',
    record: 'currentRecord',
    relationFieldUniversalIdentifier: CONTRACT_COMPANY_FIELD_ID,
    fieldUniversalIdentifier: COMPANY_TIER_FIELD_ID,
  },
  right: { type: 'LITERAL', value: 1 },
};

const findContractObjectId = async () => {
  const { objects } = await findManyObjectMetadata({
    expectToFail: false,
    input: { filter: {}, paging: { first: 1000 } },
    gqlFields: 'id universalIdentifier',
  });

  return objects.find(
    ({ universalIdentifier }) => universalIdentifier === CONTRACT_OBJECT_ID,
  )?.id;
};

describe('Uninstall an application whose object has a tab rule reading a field the application adds to Company', () => {
  beforeAll(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: APP_ID,
      name: 'Tab rule app',
      description: 'App adding an object and a Company field it reads',
      sourcePath: 'test-tab-rule-app',
    });

    const { errors } = await syncApplication({
      manifest: buildBaseManifest({
        appId: APP_ID,
        roleId: APP_ROLE_ID,
        overrides: {
          objects: [
            buildDefaultObjectManifest({
              applicationUniversalIdentifier: APP_ID,
              universalIdentifier: CONTRACT_OBJECT_ID,
              nameSingular: 'tabRuleContract',
              namePlural: 'tabRuleContracts',
              labelSingular: 'Tab rule contract',
              labelPlural: 'Tab rule contracts',
              additionalFields: [CONTRACT_COMPANY_FIELD],
            }),
          ],
          fields: [COMPANY_CONTRACTS_FIELD, COMPANY_TIER_FIELD],
        },
      }),
      expectToFail: false,
    });

    expect(errors).toBeUndefined();
  }, 60000);

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APP_ID,
    });
  });

  it('uninstalls the application', async () => {
    const contractObjectId = await findContractObjectId();

    assertIsDefinedOrThrow(contractObjectId);

    const { data: layoutsData } = await findPageLayouts({
      expectToFail: false,
      input: { objectMetadataId: contractObjectId },
    });

    const recordPageLayout = layoutsData.getPageLayouts.find(
      ({ type }) => type === PageLayoutType.RECORD_PAGE,
    );

    assertIsDefinedOrThrow(recordPageLayout);

    const { data: tabsData } = await findPageLayoutTabs({
      expectToFail: false,
      input: { pageLayoutId: recordPageLayout.id },
    });

    const { errors: updateErrors } = await updateOnePageLayoutTab({
      expectToFail: false,
      input: {
        id: tabsData.getPageLayoutTabs[0].id,
        conditionalAvailability: RULE_READING_COMPANY_TIER,
      },
    });

    expect(updateErrors).toBeUndefined();

    const { data: uninstallData, errors: uninstallErrors } =
      await uninstallApplication({
        universalIdentifier: APP_ID,
        expectToFail: false,
      });

    expect(uninstallErrors).toBeUndefined();
    expect(uninstallData.uninstallApplication).toBe(true);
    expect(await findContractObjectId()).toBeUndefined();
  }, 60000);
});
