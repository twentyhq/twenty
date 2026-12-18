import {
  FieldMetadataType,
  RelationType,
  ViewFilterOperand,
} from 'twenty-shared/types';
import { WorkflowActionType } from 'twenty-shared/workflow';

import { addAllFlatEntitiesToFlatEntityMaps } from 'src/engine/core-modules/application/application-manifest/utils/__tests__/add-all-flat-entities-to-flat-entity-maps.test-util';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { getRecordFilterIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-record-filter-issues.util';
import { type WorkflowFindRecordsAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

const OPPORTUNITY_OBJECT_ID = '33333333-3333-4333-8333-333333333333';
const COMPANY_OBJECT_ID = '44444444-4444-4444-8444-444444444444';
const PERSON_OBJECT_ID = '55555555-5555-4555-8555-555555555555';

const STAGE_FIELD_ID = '22222222-2222-4222-8222-222222222222';
const OPPORTUNITY_COMPANY_FIELD_ID = '66666666-6666-4666-8666-666666666666';
const OPPORTUNITY_PEOPLE_FIELD_ID = '77777777-7777-4777-8777-777777777777';
const COMPANY_NAME_FIELD_ID = '88888888-8888-4888-8888-888888888888';
const COMPANY_PEOPLE_FIELD_ID = '99999999-9999-4999-8999-999999999999';
const PERSON_CITY_FIELD_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const CONTACT_EMAILS_FIELD_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const PERSON_NICKNAME_FIELD_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

const buildRelationField = ({
  id,
  objectMetadataId,
  name,
  relationTargetObjectMetadataId,
  relationType,
}: {
  id: string;
  objectMetadataId: string;
  name: string;
  relationTargetObjectMetadataId: string;
  relationType: RelationType;
}) =>
  getFlatFieldMetadataMock({
    id,
    universalIdentifier: id,
    objectMetadataId,
    objectMetadataUniversalIdentifier: objectMetadataId,
    name,
    type: FieldMetadataType.RELATION,
    relationTargetObjectMetadataId,
    relationTargetObjectMetadataUniversalIdentifier:
      relationTargetObjectMetadataId,
    settings: { relationType },
    universalSettings: { relationType },
  });

const buildField = ({
  id,
  objectMetadataId,
  name,
  type,
  isActive = true,
}: {
  id: string;
  objectMetadataId: string;
  name: string;
  type: FieldMetadataType;
  isActive?: boolean;
}) =>
  getFlatFieldMetadataMock({
    id,
    universalIdentifier: id,
    objectMetadataId,
    objectMetadataUniversalIdentifier: objectMetadataId,
    name,
    type,
    isActive,
  });

const flatFieldMetadataMaps = addAllFlatEntitiesToFlatEntityMaps({
  flatEntities: [
    buildField({
      id: STAGE_FIELD_ID,
      objectMetadataId: OPPORTUNITY_OBJECT_ID,
      name: 'stage',
      type: FieldMetadataType.SELECT,
    }),
    buildField({
      id: CONTACT_EMAILS_FIELD_ID,
      objectMetadataId: OPPORTUNITY_OBJECT_ID,
      name: 'contactEmails',
      type: FieldMetadataType.EMAILS,
    }),
    buildRelationField({
      id: OPPORTUNITY_COMPANY_FIELD_ID,
      objectMetadataId: OPPORTUNITY_OBJECT_ID,
      name: 'company',
      relationTargetObjectMetadataId: COMPANY_OBJECT_ID,
      relationType: RelationType.MANY_TO_ONE,
    }),
    buildRelationField({
      id: OPPORTUNITY_PEOPLE_FIELD_ID,
      objectMetadataId: OPPORTUNITY_OBJECT_ID,
      name: 'people',
      relationTargetObjectMetadataId: PERSON_OBJECT_ID,
      relationType: RelationType.ONE_TO_MANY,
    }),
    buildField({
      id: COMPANY_NAME_FIELD_ID,
      objectMetadataId: COMPANY_OBJECT_ID,
      name: 'name',
      type: FieldMetadataType.TEXT,
    }),
    buildRelationField({
      id: COMPANY_PEOPLE_FIELD_ID,
      objectMetadataId: COMPANY_OBJECT_ID,
      name: 'people',
      relationTargetObjectMetadataId: PERSON_OBJECT_ID,
      relationType: RelationType.ONE_TO_MANY,
    }),
    buildField({
      id: PERSON_CITY_FIELD_ID,
      objectMetadataId: PERSON_OBJECT_ID,
      name: 'city',
      type: FieldMetadataType.TEXT,
    }),
    buildField({
      id: PERSON_NICKNAME_FIELD_ID,
      objectMetadataId: PERSON_OBJECT_ID,
      name: 'nickname',
      type: FieldMetadataType.TEXT,
      isActive: false,
    }),
  ],
  flatEntityMaps: createEmptyFlatEntityMaps(),
});

const flatObjectMetadata = getFlatObjectMetadataMock({
  id: OPPORTUNITY_OBJECT_ID,
  universalIdentifier: OPPORTUNITY_OBJECT_ID,
  nameSingular: 'opportunity',
  fieldIds: [
    STAGE_FIELD_ID,
    OPPORTUNITY_COMPANY_FIELD_ID,
    OPPORTUNITY_PEOPLE_FIELD_ID,
    CONTACT_EMAILS_FIELD_ID,
  ],
});

const buildFindRecordsStep = ({
  fieldMetadataId,
  relationTargetFieldMetadataId,
  operand = ViewFilterOperand.IS,
  value,
}: {
  fieldMetadataId: string;
  relationTargetFieldMetadataId?: string;
  operand?: ViewFilterOperand;
  value: string;
}): WorkflowFindRecordsAction => ({
  id: 'step-1',
  name: 'Find Opportunities',
  type: WorkflowActionType.FIND_RECORDS,
  valid: true,
  settings: {
    outputSchema: {},
    errorHandlingOptions: {
      retryOnFailure: { value: 0 },
      continueOnFailure: { value: false },
    },
    input: {
      objectName: 'opportunity',
      filter: {
        recordFilters: [
          {
            fieldMetadataId,
            relationTargetFieldMetadataId,
            operand,
            value,
          },
        ],
      },
    },
  },
});

const getIssues = (step: WorkflowFindRecordsAction) =>
  getRecordFilterIssues({
    step,
    path: 'settings.input.filter',
    value: step.settings.input.filter,
    flatObjectMetadata,
    flatObjectMetadataMaps: addAllFlatEntitiesToFlatEntityMaps({
      flatEntities: [flatObjectMetadata],
      flatEntityMaps: createEmptyFlatEntityMaps(),
    }),
    flatFieldMetadataMaps,
    objectIdByNameSingular: {
      [flatObjectMetadata.nameSingular]: flatObjectMetadata.id,
    },
    application: null,
  });

const FILTER_PATH = 'settings.input.filter.recordFilters.0';

describe('getRecordFilterIssues', () => {
  describe('filter values', () => {
    it('accepts a stringified array of options', () => {
      expect(
        getIssues(
          buildFindRecordsStep({
            fieldMetadataId: STAGE_FIELD_ID,
            value: '["WON"]',
          }),
        ),
      ).toEqual([]);
    });

    it('flags a bare option value on a select field', () => {
      expect(
        getIssues(
          buildFindRecordsStep({
            fieldMetadataId: STAGE_FIELD_ID,
            value: 'WON',
          }),
        ),
      ).toEqual([
        expect.objectContaining({
          code: 'INVALID_RECORD_FILTER_VALUE',
          stepId: 'step-1',
        }),
      ]);
    });

    it('skips values holding a variable', () => {
      expect(
        getIssues(
          buildFindRecordsStep({
            fieldMetadataId: STAGE_FIELD_ID,
            value: '{{trigger.object.stage}}',
          }),
        ),
      ).toEqual([]);
    });
  });

  describe('filter fields', () => {
    it('accepts a field of a record reached through a many-to-one relation', () => {
      expect(
        getIssues(
          buildFindRecordsStep({
            fieldMetadataId: OPPORTUNITY_COMPANY_FIELD_ID,
            relationTargetFieldMetadataId: COMPANY_NAME_FIELD_ID,
            operand: ViewFilterOperand.CONTAINS,
            value: '{{trigger.object.name}}',
          }),
        ),
      ).toEqual([]);
    });

    it('accepts a field of the records reached through a one-to-many relation', () => {
      expect(
        getIssues(
          buildFindRecordsStep({
            fieldMetadataId: OPPORTUNITY_PEOPLE_FIELD_ID,
            relationTargetFieldMetadataId: PERSON_CITY_FIELD_ID,
            operand: ViewFilterOperand.CONTAINS,
            value: 'Paris',
          }),
        ),
      ).toEqual([]);
    });

    it('flags a deactivated field of the related records', () => {
      expect(
        getIssues(
          buildFindRecordsStep({
            fieldMetadataId: OPPORTUNITY_PEOPLE_FIELD_ID,
            relationTargetFieldMetadataId: PERSON_NICKNAME_FIELD_ID,
            operand: ViewFilterOperand.CONTAINS,
            value: 'Bob',
          }),
        ),
      ).toEqual([
        expect.objectContaining({
          code: 'FIELD_REFERENCE_NOT_SUPPORTED',
          path: `${FILTER_PATH}.relationTargetFieldMetadataId`,
          message: expect.stringContaining(
            '"people.nickname" is a deactivated field',
          ),
        }),
      ]);
    });

    it('flags a field of another object, even when the value is a variable', () => {
      expect(
        getIssues(
          buildFindRecordsStep({
            fieldMetadataId: PERSON_CITY_FIELD_ID,
            value: '{{trigger.object.city}}',
          }),
        ),
      ).toEqual([
        expect.objectContaining({
          code: 'FIELD_NOT_FOUND',
          path: `${FILTER_PATH}.fieldMetadataId`,
          message: expect.stringContaining('is not a field of opportunity'),
        }),
      ]);
    });

    it('suggests the id of a field given by its name', () => {
      expect(
        getIssues(
          buildFindRecordsStep({ fieldMetadataId: 'stage', value: '' }),
        ),
      ).toEqual([
        expect.objectContaining({
          code: 'FIELD_NOT_FOUND',
          path: `${FILTER_PATH}.fieldMetadataId`,
          suggestions: [STAGE_FIELD_ID],
        }),
      ]);
    });

    it('flags an unknown field id without a suggestion', () => {
      expect(
        getIssues(
          buildFindRecordsStep({
            fieldMetadataId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
            value: '',
          }),
        ),
      ).toEqual([
        expect.objectContaining({
          code: 'FIELD_NOT_FOUND',
          suggestions: undefined,
        }),
      ]);
    });

    it('flags a one-to-many relation compared directly', () => {
      expect(
        getIssues(
          buildFindRecordsStep({
            fieldMetadataId: OPPORTUNITY_PEOPLE_FIELD_ID,
            value: '{{trigger.object.id}}',
          }),
        ),
      ).toEqual([
        expect.objectContaining({
          code: 'FIELD_REFERENCE_NOT_SUPPORTED',
          path: `${FILTER_PATH}.fieldMetadataId`,
          message: expect.stringContaining(
            '"people" is a one-to-many relation',
          ),
        }),
      ]);
    });

    it('flags a relation target that is a one-to-many relation', () => {
      expect(
        getIssues(
          buildFindRecordsStep({
            fieldMetadataId: OPPORTUNITY_COMPANY_FIELD_ID,
            relationTargetFieldMetadataId: COMPANY_PEOPLE_FIELD_ID,
            value: '{{trigger.object.id}}',
          }),
        ),
      ).toEqual([
        expect.objectContaining({
          code: 'FIELD_REFERENCE_NOT_SUPPORTED',
          path: `${FILTER_PATH}.relationTargetFieldMetadataId`,
          message: expect.stringContaining(
            '"company.people" is a one-to-many relation',
          ),
        }),
      ]);
    });

    it('flags a relation target that is not on the related object', () => {
      expect(
        getIssues(
          buildFindRecordsStep({
            fieldMetadataId: OPPORTUNITY_COMPANY_FIELD_ID,
            relationTargetFieldMetadataId: PERSON_CITY_FIELD_ID,
            value: 'Paris',
          }),
        ),
      ).toEqual([
        expect.objectContaining({
          code: 'FIELD_NOT_FOUND',
          path: `${FILTER_PATH}.relationTargetFieldMetadataId`,
          message: expect.stringContaining('is not a field of the record'),
        }),
      ]);
    });

    it('flags a relation target on a field that is not a relation', () => {
      expect(
        getIssues(
          buildFindRecordsStep({
            fieldMetadataId: STAGE_FIELD_ID,
            relationTargetFieldMetadataId: COMPANY_NAME_FIELD_ID,
            value: '["WON"]',
          }),
        ),
      ).toEqual([
        expect.objectContaining({
          code: 'FIELD_REFERENCE_NOT_SUPPORTED',
          path: `${FILTER_PATH}.relationTargetFieldMetadataId`,
          message: expect.stringContaining(
            '"stage" is not a relation a filter can follow',
          ),
        }),
      ]);
    });
  });

  describe('filter operands', () => {
    it('flags an operand the field type does not support, even when the value is a variable', () => {
      expect(
        getIssues(
          buildFindRecordsStep({
            fieldMetadataId: CONTACT_EMAILS_FIELD_ID,
            operand: ViewFilterOperand.IS,
            value: '{{trigger.email}}',
          }),
        ),
      ).toEqual([
        expect.objectContaining({
          code: 'RECORD_FILTER_OPERAND_NOT_SUPPORTED',
          stepId: 'step-1',
          message: expect.stringContaining(
            'Supported operands: CONTAINS, DOES_NOT_CONTAIN',
          ),
        }),
      ]);
    });

    it('accepts an operand the field type supports', () => {
      expect(
        getIssues(
          buildFindRecordsStep({
            fieldMetadataId: CONTACT_EMAILS_FIELD_ID,
            operand: ViewFilterOperand.CONTAINS,
            value: '{{trigger.email}}',
          }),
        ),
      ).toEqual([]);
    });
  });
});
