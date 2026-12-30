import { type StoredExpressionTree } from 'twenty-shared/types';

import {
  buildFlatTriggerDerivationLookup,
  COMPANY,
  COMPANY_ACCOUNT_OWNER,
  COMPANY_EMPLOYEES,
  COMPANY_NAME,
} from 'src/engine/metadata-modules/flat-trigger/utils/__tests__/flat-trigger-derivation-lookup.fixture';
import { deriveUniversalTriggerDatabaseEventSettings } from 'src/engine/metadata-modules/flat-trigger/utils/derive-universal-trigger-database-event-settings.util';

const derive = (
  settings: Parameters<
    typeof deriveUniversalTriggerDatabaseEventSettings
  >[0]['settings'],
) =>
  deriveUniversalTriggerDatabaseEventSettings({
    settings,
    lookup: buildFlatTriggerDerivationLookup(),
  });

const CONDITION_TREE: StoredExpressionTree = {
  type: 'COMPARISON',
  operator: 'GREATER_THAN',
  left: { type: 'FIELD', fieldUniversalIdentifier: COMPANY_EMPLOYEES },
  right: { type: 'LITERAL', value: 100 },
};

describe('deriveUniversalTriggerDatabaseEventSettings', () => {
  it('turns an object and an action into their references', () => {
    expect(derive({ eventName: 'company.created' })).toEqual({
      objectMetadataUniversalIdentifier: COMPANY,
      action: 'created',
    });
  });

  it('leaves out what a wildcard stands for', () => {
    expect(derive({ eventName: '*.created' })).toEqual({ action: 'created' });
    expect(derive({ eventName: 'company.*' })).toEqual({
      objectMetadataUniversalIdentifier: COMPANY,
    });
    expect(derive({ eventName: '*.*' })).toEqual({});
  });

  it('marks an object that no longer exists as unresolved', () => {
    expect(derive({ eventName: 'renamedObject.created' })).toEqual({
      objectMetadataUniversalIdentifier: null,
      action: 'created',
    });
  });

  it('produces nothing for an event name it cannot read', () => {
    expect(derive({ eventName: 'company' })).toBeUndefined();
    expect(derive({ eventName: 'company.archived' })).toBeUndefined();
    expect(derive({ eventName: 'company.created.extra' })).toBeUndefined();
    expect(derive({ eventName: '.created' })).toBeUndefined();
  });

  it('resolves watched fields by the name update events carry', () => {
    expect(
      derive({
        eventName: 'company.updated',
        updatedFields: ['name', 'accountOwnerId'],
      }),
    ).toEqual({
      objectMetadataUniversalIdentifier: COMPANY,
      action: 'updated',
      watchedFieldMetadataUniversalIdentifiers: [
        COMPANY_NAME,
        COMPANY_ACCOUNT_OWNER,
      ],
    });
    expect(derive({ eventName: 'company.*', updatedFields: ['name'] })).toEqual(
      {
        objectMetadataUniversalIdentifier: COMPANY,
        watchedFieldMetadataUniversalIdentifiers: [COMPANY_NAME],
      },
    );
  });

  it('resolves a relation watched by its own name, once', () => {
    expect(
      derive({
        eventName: 'company.updated',
        updatedFields: ['accountOwner', 'accountOwnerId'],
      }),
    ).toEqual({
      objectMetadataUniversalIdentifier: COMPANY,
      action: 'updated',
      watchedFieldMetadataUniversalIdentifiers: [COMPANY_ACCOUNT_OWNER],
    });
  });

  it('drops a watched name no field has while another one resolves', () => {
    expect(
      derive({
        eventName: 'company.upserted',
        updatedFields: ['name', 'deletedField', 'people'],
      }),
    ).toEqual({
      objectMetadataUniversalIdentifier: COMPANY,
      action: 'upserted',
      watchedFieldMetadataUniversalIdentifiers: [COMPANY_NAME],
    });
  });

  it('marks watched fields as unresolved when none resolves', () => {
    expect(
      derive({ eventName: 'company.updated', updatedFields: ['deletedField'] }),
    ).toEqual({
      objectMetadataUniversalIdentifier: COMPANY,
      action: 'updated',
      watchedFieldMetadataUniversalIdentifiers: [null],
    });
  });

  it('ignores watched fields where updates never read them', () => {
    expect(
      derive({ eventName: 'company.created', updatedFields: ['name'] }),
    ).toEqual({
      objectMetadataUniversalIdentifier: COMPANY,
      action: 'created',
    });
    expect(derive({ eventName: 'company.updated', updatedFields: [] })).toEqual(
      { objectMetadataUniversalIdentifier: COMPANY, action: 'updated' },
    );
  });

  it('produces nothing for watched fields on every object', () => {
    expect(
      derive({ eventName: '*.updated', updatedFields: ['name'] }),
    ).toBeUndefined();
  });

  it('carries the batch mode and the condition tree', () => {
    expect(
      derive({
        eventName: 'company.updated',
        batchMode: true,
        conditionTree: CONDITION_TREE,
      }),
    ).toEqual({
      objectMetadataUniversalIdentifier: COMPANY,
      action: 'updated',
      batchMode: true,
      conditionTree: CONDITION_TREE,
    });
  });

  it('compiles a text condition stored without a tree', () => {
    expect(
      derive({ eventName: 'company.updated', condition: 'employees > 100' }),
    ).toEqual({
      objectMetadataUniversalIdentifier: COMPANY,
      action: 'updated',
      conditionTree: CONDITION_TREE,
    });
  });

  it('prefers the stored tree over the text it came from', () => {
    expect(
      derive({
        eventName: 'company.updated',
        condition: 'this text is not an expression',
        conditionTree: CONDITION_TREE,
      })?.conditionTree,
    ).toEqual(CONDITION_TREE);
  });

  it('produces nothing for a stored tree that cannot be read', () => {
    expect(
      derive({
        eventName: 'company.updated',
        conditionTree: { type: 'UNKNOWN' },
      }),
    ).toBeUndefined();
  });

  it('produces nothing for settings that are not database event settings', () => {
    expect(derive({ eventName: 42 })).toBeUndefined();
    expect(
      derive({
        eventName: 'company.updated',
        updatedFields: 'name',
        batchMode: 'yes',
      }),
    ).toEqual({
      objectMetadataUniversalIdentifier: COMPANY,
      action: 'updated',
    });
  });

  it('produces nothing rather than lose a condition', () => {
    expect(
      derive({ eventName: 'company.updated', condition: 'deletedField > 1' }),
    ).toBeUndefined();
    expect(
      derive({ eventName: 'renamedObject.updated', condition: 'name == "a"' }),
    ).toBeUndefined();
    expect(
      derive({ eventName: '*.updated', condition: 'name == "a"' }),
    ).toBeUndefined();
    expect(
      derive({ eventName: '*.updated', conditionTree: CONDITION_TREE }),
    ).toBeUndefined();
  });
});
