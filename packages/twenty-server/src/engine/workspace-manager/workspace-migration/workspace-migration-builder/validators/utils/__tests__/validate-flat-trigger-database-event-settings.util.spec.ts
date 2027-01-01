import {
  type TriggerSettings,
  type UniversalTriggerSettings,
} from 'twenty-shared/application';
import { FieldMetadataType, RelationType } from 'twenty-shared/types';

import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { validateFlatTriggerDatabaseEventSettings } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-trigger-database-event-settings.util';

const COMPANY_OBJECT_UNIVERSAL_IDENTIFIER = 'company-object';
const STAGE_FIELD_UNIVERSAL_IDENTIFIER = 'stage-field';
const PEOPLE_FIELD_UNIVERSAL_IDENTIFIER = 'people-field';
const PERSON_NAME_FIELD_UNIVERSAL_IDENTIFIER = 'person-name-field';

const flatObjectMetadataMaps = {
  byUniversalIdentifier: {
    [COMPANY_OBJECT_UNIVERSAL_IDENTIFIER]: getFlatObjectMetadataMock({
      universalIdentifier: COMPANY_OBJECT_UNIVERSAL_IDENTIFIER,
    }),
  },
};

const flatFieldMetadataMaps = {
  byUniversalIdentifier: {
    [STAGE_FIELD_UNIVERSAL_IDENTIFIER]: getFlatFieldMetadataMock({
      universalIdentifier: STAGE_FIELD_UNIVERSAL_IDENTIFIER,
      objectMetadataId: 'company-object-id',
      objectMetadataUniversalIdentifier: COMPANY_OBJECT_UNIVERSAL_IDENTIFIER,
      type: FieldMetadataType.TEXT,
      name: 'stage',
    }),
    [PEOPLE_FIELD_UNIVERSAL_IDENTIFIER]: getFlatFieldMetadataMock({
      universalIdentifier: PEOPLE_FIELD_UNIVERSAL_IDENTIFIER,
      objectMetadataId: 'company-object-id',
      objectMetadataUniversalIdentifier: COMPANY_OBJECT_UNIVERSAL_IDENTIFIER,
      type: FieldMetadataType.RELATION,
      name: 'people',
      universalSettings: { relationType: RelationType.ONE_TO_MANY },
    }),
    [PERSON_NAME_FIELD_UNIVERSAL_IDENTIFIER]: getFlatFieldMetadataMock({
      universalIdentifier: PERSON_NAME_FIELD_UNIVERSAL_IDENTIFIER,
      objectMetadataId: 'person-object-id',
      objectMetadataUniversalIdentifier: 'person-object',
      type: FieldMetadataType.TEXT,
      name: 'name',
    }),
  },
};

const validate = ({
  universalSettings,
  shouldListenToOneObjectAndAction = false,
}: {
  universalSettings: Partial<UniversalTriggerSettings<'DATABASE_EVENT'>>;
  shouldListenToOneObjectAndAction?: boolean;
}) =>
  validateFlatTriggerDatabaseEventSettings({
    universalSettings: {
      objectMetadataUniversalIdentifier: COMPANY_OBJECT_UNIVERSAL_IDENTIFIER,
      action: 'updated',
      ...universalSettings,
    },
    shouldListenToOneObjectAndAction,
    flatObjectMetadataMaps,
    flatFieldMetadataMaps,
  });

const CONDITION_TREE: NonNullable<
  TriggerSettings<'DATABASE_EVENT'>['conditionTree']
> = {};

describe('validateFlatTriggerDatabaseEventSettings', () => {
  it('should accept a trigger watching a field of its object', () => {
    expect(
      validate({
        universalSettings: {
          watchedFieldMetadataUniversalIdentifiers: [
            STAGE_FIELD_UNIVERSAL_IDENTIFIER,
          ],
          batchMode: true,
        },
      }),
    ).toEqual([]);
  });

  it('should accept a trigger on any object and any action', () => {
    expect(
      validate({
        universalSettings: {
          objectMetadataUniversalIdentifier: undefined,
          action: undefined,
        },
      }),
    ).toEqual([]);
  });

  it('should reject any object or any action for a trigger that starts an agent', () => {
    expect(
      validate({
        universalSettings: { action: undefined },
        shouldListenToOneObjectAndAction: true,
      }),
    ).toHaveLength(1);
  });

  it.each([
    ['that does not exist', 'deleted-object'],
    ['that could not be resolved', null],
  ])(
    'should reject an object %s',
    (_case, objectMetadataUniversalIdentifier) => {
      expect(
        validate({ universalSettings: { objectMetadataUniversalIdentifier } }),
      ).toHaveLength(1);
    },
  );

  it('should reject watched fields on a created trigger', () => {
    expect(
      validate({
        universalSettings: {
          action: 'created',
          watchedFieldMetadataUniversalIdentifiers: [
            STAGE_FIELD_UNIVERSAL_IDENTIFIER,
          ],
        },
      }),
    ).toHaveLength(1);
  });

  it.each([
    ['of another object', PERSON_NAME_FIELD_UNIVERSAL_IDENTIFIER],
    ['that does not exist', 'deleted-field'],
    ['that could not be resolved', null],
    ['that is a relation to many records', PEOPLE_FIELD_UNIVERSAL_IDENTIFIER],
  ])('should reject a watched field %s', (_case, watchedField) => {
    expect(
      validate({
        universalSettings: {
          watchedFieldMetadataUniversalIdentifiers: [watchedField],
        },
      }),
    ).toHaveLength(1);
  });

  it('should reject watched fields without an object', () => {
    expect(
      validate({
        universalSettings: {
          objectMetadataUniversalIdentifier: undefined,
          watchedFieldMetadataUniversalIdentifiers: [
            STAGE_FIELD_UNIVERSAL_IDENTIFIER,
          ],
        },
      }),
    ).toHaveLength(1);
  });

  it('should reject a condition on a trigger that listens to every object', () => {
    expect(
      validate({
        universalSettings: {
          objectMetadataUniversalIdentifier: undefined,
          conditionTree: CONDITION_TREE,
        },
      }),
    ).toHaveLength(1);
  });

  it('should reject a condition that is not an expression tree', () => {
    expect(
      validate({ universalSettings: { conditionTree: CONDITION_TREE } }),
    ).toHaveLength(1);
  });
});
