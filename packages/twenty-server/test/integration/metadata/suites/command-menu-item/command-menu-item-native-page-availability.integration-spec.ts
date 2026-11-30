import { createCommandMenuItem } from 'test/integration/metadata/suites/command-menu-item/utils/create-command-menu-item.util';
import { deleteCommandMenuItem } from 'test/integration/metadata/suites/command-menu-item/utils/delete-command-menu-item.util';
import { updateCommandMenuItem } from 'test/integration/metadata/suites/command-menu-item/utils/update-command-menu-item.util';
import { findManyObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/find-many-object-metadata.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import { type NativePageKey } from 'twenty-shared/types';

import { EngineComponentKey } from 'src/engine/metadata-modules/command-menu-item/enums/engine-component-key.enum';

describe('CommandMenuItem native page availability', () => {
  let companyObjectMetadataId: string;

  beforeAll(async () => {
    const { objects } = await findManyObjectMetadata({
      expectToFail: false,
      input: {
        filter: {},
        paging: { first: 1000 },
      },
      gqlFields: `
        id
        nameSingular
      `,
    });

    jestExpectToBeDefined(objects);

    const companyObjectMetadata = objects.find(
      (object: { nameSingular: string }) => object.nameSingular === 'company',
    );

    jestExpectToBeDefined(companyObjectMetadata);

    companyObjectMetadataId = companyObjectMetadata.id;
  });

  it('should create a command menu item scoped to the workflows native page', async () => {
    const { data } = await createCommandMenuItem({
      expectToFail: false,
      input: {
        engineComponentKey: EngineComponentKey.GO_TO_WORKFLOWS,
        label: 'Workflows page command',
        availabilityNativePageKey: 'workflows',
      },
    });

    expect(data.createCommandMenuItem.availabilityNativePageKey).toBe(
      'workflows',
    );
    expect(data.createCommandMenuItem.availabilityObjectMetadataId).toBeNull();

    await deleteCommandMenuItem({
      expectToFail: false,
      input: { id: data.createCommandMenuItem.id },
    });
  });

  it('should clear the native page scope when re-scoping to an object', async () => {
    const { data: createData } = await createCommandMenuItem({
      expectToFail: false,
      input: {
        engineComponentKey: EngineComponentKey.GO_TO_WORKFLOWS,
        label: 'Re-scoped command',
        availabilityNativePageKey: 'workflows',
      },
    });

    const { data } = await updateCommandMenuItem({
      expectToFail: false,
      input: {
        id: createData.createCommandMenuItem.id,
        availabilityObjectMetadataId: companyObjectMetadataId,
      },
      gqlFields: `
        id
        availabilityObjectMetadataId
        availabilityNativePageKey
      `,
    });

    expect(data.updateCommandMenuItem.availabilityObjectMetadataId).toBe(
      companyObjectMetadataId,
    );
    expect(data.updateCommandMenuItem.availabilityNativePageKey).toBeNull();

    await deleteCommandMenuItem({
      expectToFail: false,
      input: { id: createData.createCommandMenuItem.id },
    });
  });

  it('should accept the deprecated availabilityCoreObjectName alias', async () => {
    const { data } = await createCommandMenuItem({
      expectToFail: false,
      input: {
        engineComponentKey: EngineComponentKey.GO_TO_WORKFLOWS,
        label: 'Deprecated alias command',
        availabilityCoreObjectName: 'workflow',
      },
      gqlFields: `
        id
        availabilityNativePageKey
        availabilityCoreObjectName
      `,
    });

    expect(data.createCommandMenuItem.availabilityNativePageKey).toBe(
      'workflows',
    );
    expect(data.createCommandMenuItem.availabilityCoreObjectName).toBe(
      'workflow',
    );

    await deleteCommandMenuItem({
      expectToFail: false,
      input: { id: data.createCommandMenuItem.id },
    });
  });

  it('should fail when targeting both an object and a native page', async () => {
    const { errors } = await createCommandMenuItem({
      expectToFail: true,
      input: {
        engineComponentKey: EngineComponentKey.GO_TO_WORKFLOWS,
        label: 'Ambiguous command',
        availabilityObjectMetadataId: companyObjectMetadataId,
        availabilityNativePageKey: 'workflows',
      },
    });

    jestExpectToBeDefined(errors);
    expect(JSON.stringify(errors)).toContain(
      'A command menu item cannot target both an object and a native page',
    );
  });

  it('should fail for an unknown native page', async () => {
    const { errors } = await createCommandMenuItem({
      expectToFail: true,
      input: {
        engineComponentKey: EngineComponentKey.GO_TO_WORKFLOWS,
        label: 'Unknown native page command',
        availabilityNativePageKey: 'workflow' as NativePageKey,
      },
    });

    jestExpectToBeDefined(errors);
    expect(errors).toHaveLength(1);
  });
});
