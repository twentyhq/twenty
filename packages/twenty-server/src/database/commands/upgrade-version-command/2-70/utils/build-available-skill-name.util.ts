import { SKILL_NAME_MAX_LENGTH } from 'src/database/commands/upgrade-version-command/2-70/constants/skill-name-max-length.constant';

const FALLBACK_SKILL_NAME = 'skill';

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

const withSuffix = ({ name, suffix }: { name: string; suffix: string }) =>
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

  while (takenNames.has(withSuffix({ name: baseName, suffix: `-${suffixNumber}` }))) {
    suffixNumber++;
  }

  return withSuffix({ name: baseName, suffix: `-${suffixNumber}` });
};
