import { ICON_NAMES, type IconName } from 'twenty-shared/glyph';
import { isDefined } from 'twenty-shared/utils';

const ICON_NAME_PREFIX = 'icon';

const buildLooseIconName = (value: string): string =>
  value.toLowerCase().replace(/[^a-z0-9]/g, '');

const ICON_NAME_BY_LOOSE_NAME: ReadonlyMap<string, IconName> = new Map(
  ICON_NAMES.map((iconName) => [
    buildLooseIconName(iconName).slice(ICON_NAME_PREFIX.length),
    iconName,
  ]),
);

export const findIconNameByLooseName = (
  value: string,
): IconName | undefined => {
  const looseName = buildLooseIconName(value);
  const iconNameWithoutPrefix = looseName.startsWith(ICON_NAME_PREFIX)
    ? ICON_NAME_BY_LOOSE_NAME.get(looseName.slice(ICON_NAME_PREFIX.length))
    : undefined;

  return isDefined(iconNameWithoutPrefix)
    ? iconNameWithoutPrefix
    : ICON_NAME_BY_LOOSE_NAME.get(looseName);
};
