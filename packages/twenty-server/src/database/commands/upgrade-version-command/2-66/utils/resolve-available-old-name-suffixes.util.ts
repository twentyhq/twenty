const OLD_NAME_SUFFIX = 'Old';
const OLD_LABEL_SUFFIX = ' (Old)';

export const resolveAvailableOldNameSuffixes = ({
  isNameSuffixTaken,
}: {
  isNameSuffixTaken: (nameSuffix: string) => boolean;
}): { nameSuffix: string; labelSuffix: string } => {
  let attempt = 1;
  let nameSuffix = OLD_NAME_SUFFIX;

  while (isNameSuffixTaken(nameSuffix)) {
    attempt++;
    nameSuffix = `${OLD_NAME_SUFFIX}${attempt}`;
  }

  return {
    nameSuffix,
    labelSuffix:
      attempt === 1 ? OLD_LABEL_SUFFIX : `${OLD_LABEL_SUFFIX} ${attempt}`,
  };
};
