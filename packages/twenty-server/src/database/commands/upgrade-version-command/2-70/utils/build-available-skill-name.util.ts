const SKILL_NAME_MAX_LENGTH = 64;
const SKILL_NAME_REGEX = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const FALLBACK_SKILL_NAME = 'skill';

export const isValidSkillName = (name: string): boolean =>
  name.length <= SKILL_NAME_MAX_LENGTH && SKILL_NAME_REGEX.test(name);

const toSkillName = (text: string): string =>
  text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-/, '')
    .slice(0, SKILL_NAME_MAX_LENGTH)
    .replace(/-$/, '');

const withSuffix = (name: string, suffix: string): string =>
  `${name.slice(0, SKILL_NAME_MAX_LENGTH - suffix.length).replace(/-$/, '')}${suffix}`;

export const buildAvailableSkillName = ({
  name,
  label,
  takenNames,
}: {
  name: string;
  label: string;
  takenNames: ReadonlySet<string>;
}): string => {
  const baseName = toSkillName(name) || toSkillName(label) || FALLBACK_SKILL_NAME;

  if (!takenNames.has(baseName)) {
    return baseName;
  }

  let suffixNumber = 2;

  while (takenNames.has(withSuffix(baseName, `-${suffixNumber}`))) {
    suffixNumber++;
  }

  return withSuffix(baseName, `-${suffixNumber}`);
};
