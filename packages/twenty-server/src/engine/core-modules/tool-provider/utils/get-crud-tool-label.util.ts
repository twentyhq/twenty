import { type MessageDescriptor } from '@lingui/core';
import { type APP_LOCALES, SOURCE_LOCALE } from 'twenty-shared/translations';

import { type I18nService } from 'src/engine/core-modules/i18n/i18n.service';
import { translateToolLabel } from 'src/engine/core-modules/tool-provider/utils/translate-tool-label.util';

type CrudToolLabel = {
  label: string;
};

export const getCrudToolLabels = ({
  verb,
  objectLabel,
  i18nService,
  locale,
}: {
  verb: MessageDescriptor;
  objectLabel: string;
  i18nService: I18nService;
  locale?: keyof typeof APP_LOCALES;
}): CrudToolLabel => {
  const i18n = i18nService.getI18nInstance(locale ?? SOURCE_LOCALE);
  const object = translateToolLabel(
    objectLabel,
    i18nService,
    locale,
  ).toLocaleLowerCase(locale);

  return {
    label: `${i18n._(verb)} ${object}`,
  };
};
