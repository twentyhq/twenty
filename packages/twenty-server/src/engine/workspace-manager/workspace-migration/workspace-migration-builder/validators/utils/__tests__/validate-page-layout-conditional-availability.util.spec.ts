import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { PageLayoutTabExceptionCode } from 'src/engine/metadata-modules/page-layout-tab/exceptions/page-layout-tab.exception';
import { PageLayoutWidgetExceptionCode } from 'src/engine/metadata-modules/page-layout-widget/exceptions/page-layout-widget.exception';
import { buildUniversalFlatPageLayout } from 'src/engine/workspace-manager/workspace-migration/utils/__tests__/build-universal-flat-page-layout.test-util';
import { validatePageLayoutConditionalAvailability } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-page-layout-conditional-availability.util';
import { CONDITIONAL_EVALUATION_MAX_NODE_COUNT } from 'twenty-shared/conditional-evaluation';
import { FieldMetadataType, RelationType } from 'twenty-shared/types';

const flatFieldMetadataMaps = {
  byUniversalIdentifier: {
    name: getFlatFieldMetadataMock({
      universalIdentifier: 'name',
      objectMetadataId: 'company',
      objectMetadataUniversalIdentifier: 'company',
      type: FieldMetadataType.TEXT,
    }),
    company: getFlatFieldMetadataMock({
      universalIdentifier: 'company',
      objectMetadataId: 'person',
      objectMetadataUniversalIdentifier: 'person',
      type: FieldMetadataType.RELATION,
      relationTargetObjectMetadataUniversalIdentifier: 'company',
      universalSettings: {
        relationType: RelationType.MANY_TO_ONE,
        joinColumnName: 'companyId',
      },
    }),
  },
};

const validationContext = {
  pageLayoutUniversalIdentifier: 'layout',
  flatEntityMaps: {
    flatFieldMetadataMaps,
    flatPageLayoutMaps: {
      byUniversalIdentifier: {
        layout: {
          ...buildUniversalFlatPageLayout({ universalIdentifier: 'layout' }),
          objectMetadataUniversalIdentifier: 'person',
          tabUniversalIdentifiers: [],
          filterUniversalIdentifiers: [],
          navigationMenuItemUniversalIdentifiers: [],
        },
      },
    },
  },
};

const validateConditionalAvailability = (conditionalAvailability: unknown) =>
  validatePageLayoutConditionalAvailability({
    ...validationContext,
    conditionalAvailability,
    metadataName: 'pageLayoutWidget',
  });

describe('validatePageLayoutConditionalAvailability', () => {
  it('should accept a widget without a rule', () => {
    expect(validateConditionalAvailability(null)).toEqual([]);
  });

  it('should accept a tab rule on a record field', () => {
    expect(
      validatePageLayoutConditionalAvailability({
        ...validationContext,
        conditionalAvailability: {
          type: 'COMPARISON',
          operator: 'EQUAL',
          left: { type: 'VARIABLE', path: 'currentRecord.type' },
          right: { type: 'LITERAL', value: 'VC_FUND' },
        },
        metadataName: 'pageLayoutTab',
      }),
    ).toEqual([]);
  });

  it('should refuse a bad tab rule with the tab error code', () => {
    expect(
      validatePageLayoutConditionalAvailability({
        ...validationContext,
        conditionalAvailability: { type: 'VARIABLE', path: 'devise' },
        metadataName: 'pageLayoutTab',
      }),
    ).toMatchObject([
      {
        code: PageLayoutTabExceptionCode.INVALID_PAGE_LAYOUT_TAB_DATA,
        value: { errorCode: 'UNKNOWN_NAME', errorParams: { name: 'devise' } },
      },
    ]);
  });

  it('accepts a field from the related record', () => {
    expect(
      validateConditionalAvailability({
        type: 'FIELD',
        record: 'currentRecord',
        relationFieldUniversalIdentifier: 'company',
        fieldUniversalIdentifier: 'name',
      }),
    ).toEqual([]);
  });

  it.each([
    { fieldUniversalIdentifier: 'typo', invalidIdentifier: 'typo' },
    { fieldUniversalIdentifier: 'name', invalidIdentifier: 'name' },
    {
      relationFieldUniversalIdentifier: 'missingRelation',
      fieldUniversalIdentifier: 'name',
      invalidIdentifier: 'missingRelation',
    },
    {
      relationFieldUniversalIdentifier: 'company',
      fieldUniversalIdentifier: 'company',
      invalidIdentifier: 'company',
    },
  ])(
    'refuses an unreachable field $fieldUniversalIdentifier ($invalidIdentifier)',
    ({ invalidIdentifier, ...field }) => {
      expect(
        validateConditionalAvailability({
          type: 'NOT',
          child: { type: 'FIELD', record: 'currentRecord', ...field },
        }),
      ).toMatchObject([
        {
          code: PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
          value: invalidIdentifier,
        },
      ]);
    },
  );

  it('should refuse a value that is not a tree', () => {
    expect(
      validateConditionalAvailability({ type: 'UNKNOWN_KIND' }),
    ).toMatchObject([
      {
        code: PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
        message: expect.stringContaining('Invalid visibility restriction'),
        value: { errorCode: 'INVALID_NODE' },
      },
    ]);
  });

  it('should refuse an unknown variable', () => {
    expect(
      validateConditionalAvailability({ type: 'VARIABLE', path: 'devise' }),
    ).toMatchObject([
      {
        code: PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
        message: expect.stringContaining('"devise"'),
        value: { errorCode: 'UNKNOWN_NAME', errorParams: { name: 'devise' } },
      },
    ]);
  });

  it('should refuse a tree with too many parts', () => {
    expect(
      validateConditionalAvailability({
        type: 'GROUP',
        logicalOperator: 'OR',
        children: Array.from(
          { length: CONDITIONAL_EVALUATION_MAX_NODE_COUNT },
          () => ({ type: 'LITERAL', value: true }),
        ),
      }),
    ).toMatchObject([
      {
        code: PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
        value: { errorCode: 'RULE_TOO_LARGE' },
      },
    ]);
  });
});
