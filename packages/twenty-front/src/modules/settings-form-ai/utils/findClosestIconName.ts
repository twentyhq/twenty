import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';

const ICON_PREFIX = doNotTranslate('Icon');

const MODIFIER_WORDS = new Set(['off', 'x', 'plus', 'minus', 'filled']);

const splitIconName = (iconName: string): string[] =>
  iconName
    .replace(new RegExp(`^${ICON_PREFIX}`), '')
    .split(/(?=[A-Z0-9])/)
    .filter((word) => word.length > 0)
    .map((word) => word.toLowerCase());

const isMeaningfulWord = (word: string) =>
  word.length > 1 && !MODIFIER_WORDS.has(word);

export const findClosestIconName = ({
  requestedIconName,
  iconNames,
}: {
  requestedIconName: string;
  iconNames: string[];
}): string | null => {
  const caseInsensitiveMatch = iconNames.find(
    (iconName) => iconName.toLowerCase() === requestedIconName.toLowerCase(),
  );

  if (isDefined(caseInsensitiveMatch)) {
    return caseInsensitiveMatch;
  }

  const requestedWords = splitIconName(requestedIconName);

  let closestIconName: string | null = null;
  let closestScore = 0;

  for (const iconName of iconNames) {
    const iconWords = splitIconName(iconName);
    const sharedWords = requestedWords.filter((word) =>
      iconWords.includes(word),
    );

    if (!sharedWords.some(isMeaningfulWord)) {
      continue;
    }

    const isCloser =
      sharedWords.length > closestScore ||
      (sharedWords.length === closestScore &&
        iconName.length < (closestIconName?.length ?? Infinity));

    if (isCloser) {
      closestIconName = iconName;
      closestScore = sharedWords.length;
    }
  }

  return closestIconName;
};
