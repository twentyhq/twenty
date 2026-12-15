import { isDefined } from 'twenty-shared/utils';

export const getFieldDeactivationConfirmationSubtitle = ({
  validationRulesWarning,
  pageLayoutWidgetsWarning,
}: {
  validationRulesWarning: string | undefined;
  pageLayoutWidgetsWarning: string | undefined;
}): string =>
  [validationRulesWarning, pageLayoutWidgetsWarning]
    .filter(isDefined)
    .join(' ');
