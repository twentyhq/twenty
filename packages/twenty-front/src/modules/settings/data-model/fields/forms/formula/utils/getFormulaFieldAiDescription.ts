import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { computeOptionValueFromLabel } from '@/object-metadata/utils/computeOptionValueFromLabel';
import { FieldMetadataType } from '~/generated-metadata/graphql';

type FormulaFieldAiDescriptionParams = {
  fieldType: FieldMetadataType;
  activeOptions: FieldMetadataItemOption[];
};

const getCurrentOptionValuesDescription = (
  activeOptions: FieldMetadataItemOption[],
) => {
  if (!isNonEmptyArray(activeOptions)) {
    return undefined;
  }

  const optionValues = activeOptions
    .map(({ label, value }) => doNotTranslate(`'${value}' for ${label}`))
    .join(', ');

  return doNotTranslate(`Current option values: ${optionValues}.`);
};

const OPTION_VALUE_EXAMPLE_LABELS = [
  doNotTranslate('In progress'),
  doNotTranslate('2nd round'),
];

const getNewOptionValueDescription = () => {
  const examples = OPTION_VALUE_EXAMPLE_LABELS.map((label) =>
    doNotTranslate(`'${computeOptionValueFromLabel(label)}' for ${label}`),
  ).join(' and ');

  return doNotTranslate(
    `A new option's value comes from its label: transliterated without accents, in upper case, with every run of other characters as one underscore, and OPT before a leading digit, e.g. ${examples}.`,
  );
};

const getFormulaReturnDescription = ({
  fieldType,
  activeOptions,
}: FormulaFieldAiDescriptionParams) => {
  switch (fieldType) {
    case FieldMetadataType.SELECT:
      return [
        doNotTranslate(
          'Must return the value of one of the options, in single quotes.',
        ),
        getCurrentOptionValuesDescription(activeOptions),
        getNewOptionValueDescription(),
      ]
        .filter(isDefined)
        .join(' ');
    case FieldMetadataType.RATING:
      return doNotTranslate('Must return a number from 1 to 5.');
    case FieldMetadataType.CURRENCY:
      return doNotTranslate(
        'Returns the amount in micros: 1 unit is 1,000,000.',
      );
    default:
      return undefined;
  }
};

export const getFormulaFieldAiDescription = (
  params: FormulaFieldAiDescriptionParams,
) =>
  [
    doNotTranslate(
      'Computes the field from other fields of the record. Null when people enter the value by hand.',
    ),
    getFormulaReturnDescription(params),
  ]
    .filter(isDefined)
    .join(' ');
