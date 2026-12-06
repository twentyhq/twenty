import {
  IconCircleNumber1,
  IconCircleNumber2,
  IconCircleNumber3,
  IconCircleNumber4,
  IconCircleNumber5,
  IconCircleNumber6,
  IconCircleNumber7,
  IconCircleNumber8,
  IconCircleNumber9,
  type IconComponent,
} from 'twenty-ui/icon';

const QUESTION_OPTION_NUMBER_ICONS: IconComponent[] = [
  IconCircleNumber1,
  IconCircleNumber2,
  IconCircleNumber3,
  IconCircleNumber4,
  IconCircleNumber5,
  IconCircleNumber6,
  IconCircleNumber7,
  IconCircleNumber8,
  IconCircleNumber9,
];

export const getQuestionOptionNumberIcon = (optionIndex: number) =>
  QUESTION_OPTION_NUMBER_ICONS[
    Math.min(optionIndex, QUESTION_OPTION_NUMBER_ICONS.length - 1)
  ];
