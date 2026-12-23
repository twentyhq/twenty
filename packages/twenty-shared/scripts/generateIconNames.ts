import * as fs from 'fs';
import path from 'path';
import ts from 'typescript';

import { isDefined } from '../src/utils/validation/isDefined';
import { writeStringArrayConstantFile } from './utils/writeStringArrayConstantFile';

const ALL_ICONS_VARIABLE_NAME = 'ALL_ICONS';
const ALL_ICONS_PATH = path.resolve(
  'packages/twenty-ui/src/icon/provider/internal/AllIcons.ts',
);
const ICON_NAMES_PATH = path.resolve(
  'packages/twenty-shared/src/glyph/constants/IconNames.ts',
);

const allIconsSourceFile = ts.createSourceFile(
  ALL_ICONS_PATH,
  fs.readFileSync(ALL_ICONS_PATH, 'utf-8'),
  ts.ScriptTarget.Latest,
);

const allIconsInitializer = allIconsSourceFile.statements
  .filter(ts.isVariableStatement)
  .flatMap((statement) => [...statement.declarationList.declarations])
  .find(
    (declaration) =>
      ts.isIdentifier(declaration.name) &&
      declaration.name.text === ALL_ICONS_VARIABLE_NAME,
  )?.initializer;

if (
  !isDefined(allIconsInitializer) ||
  !ts.isObjectLiteralExpression(allIconsInitializer)
) {
  throw new Error(
    `${ALL_ICONS_VARIABLE_NAME} object literal not found in ${ALL_ICONS_PATH}`,
  );
}

const iconNames = allIconsInitializer.properties.map((property) => {
  if (!isDefined(property.name) || !ts.isIdentifier(property.name)) {
    throw new Error(
      `Unsupported ${ALL_ICONS_VARIABLE_NAME} entry: ${property.getText(allIconsSourceFile)}`,
    );
  }

  return property.name.text;
});

writeStringArrayConstantFile({
  filePath: ICON_NAMES_PATH,
  constantName: 'ICON_NAMES',
  values: iconNames,
  generatedByNotice:
    'Generated from the ALL_ICONS map of twenty-ui by `npx nx generateIconNames twenty-shared`.',
});
