import { PageLayoutTabExceptionCode } from 'src/engine/metadata-modules/page-layout-tab/exceptions/page-layout-tab.exception';
import { PageLayoutWidgetExceptionCode } from 'src/engine/metadata-modules/page-layout-widget/exceptions/page-layout-widget.exception';
import { validatePageLayoutConditionalAvailability } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-page-layout-conditional-availability.util';
import { CONDITIONAL_EVALUATION_MAX_NODE_COUNT } from 'twenty-shared/conditional-evaluation';

const validateConditionalAvailability = (conditionalAvailability: unknown) =>
  validatePageLayoutConditionalAvailability({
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
