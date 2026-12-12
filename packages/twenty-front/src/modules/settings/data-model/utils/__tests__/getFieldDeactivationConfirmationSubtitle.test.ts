import { getFieldDeactivationConfirmationSubtitle } from '@/settings/data-model/utils/getFieldDeactivationConfirmationSubtitle';

const VALIDATION_RULES_WARNING =
  'This will also deactivate the validation rule.';
const PAGE_LAYOUT_WIDGETS_WARNING = 'This will also hide the widget Tasks.';

describe('getFieldDeactivationConfirmationSubtitle', () => {
  it('should be empty when nothing uses the field', () => {
    expect(
      getFieldDeactivationConfirmationSubtitle({
        validationRulesWarning: undefined,
        pageLayoutWidgetsWarning: undefined,
      }),
    ).toBe('');
  });

  it('should warn about the widgets that will be hidden', () => {
    expect(
      getFieldDeactivationConfirmationSubtitle({
        validationRulesWarning: undefined,
        pageLayoutWidgetsWarning: PAGE_LAYOUT_WIDGETS_WARNING,
      }),
    ).toBe(PAGE_LAYOUT_WIDGETS_WARNING);
  });

  it('should warn about both the rules and the widgets', () => {
    expect(
      getFieldDeactivationConfirmationSubtitle({
        validationRulesWarning: VALIDATION_RULES_WARNING,
        pageLayoutWidgetsWarning: PAGE_LAYOUT_WIDGETS_WARNING,
      }),
    ).toBe(`${VALIDATION_RULES_WARNING} ${PAGE_LAYOUT_WIDGETS_WARNING}`);
  });
});
