import { doNotTranslate } from 'twenty-shared/i18n';

const ICON_PREFIX = doNotTranslate('Icon');

const splitIconName = (iconName: string): string[] =>
  iconName
    .replace(new RegExp(`^${ICON_PREFIX}`), '')
    .split(/(?=[A-Z0-9])/)
    .filter((word) => word.length > 0)
    .map((word) => word.toLowerCase());

export const findClosestIconName = ({
  requestedIconName,
  iconNames,
}: {
  requestedIconName: string;
  iconNames: string[];
}): string | null => {
  if (iconNames.includes(requestedIconName)) {
    return requestedIconName;
  }

  const requestedWords = splitIconName(requestedIconName);

  let closestIconName: string | null = null;
  let closestScore = 0;

  for (const iconName of iconNames) {
    const iconWords = splitIconName(iconName);
    const sharedWordCount = requestedWords.filter((word) =>
      iconWords.includes(word),
    ).length;
    const isCloser =
      sharedWordCount > closestScore ||
      (sharedWordCount === closestScore &&
        sharedWordCount > 0 &&
        iconName.length < (closestIconName?.length ?? Infinity));

    if (isCloser) {
      closestIconName = iconName;
      closestScore = sharedWordCount;
    }
  }

  return closestIconName;
};
