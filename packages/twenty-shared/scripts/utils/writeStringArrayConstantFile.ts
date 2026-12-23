import * as fs from 'fs';

export const writeStringArrayConstantFile = ({
  filePath,
  constantName,
  values,
  generatedByNotice,
}: {
  filePath: string;
  constantName: string;
  values: string[];
  generatedByNotice: string;
}) => {
  const lines = [
    `// ${generatedByNotice} Do not edit by hand.`,
    `export const ${constantName}: readonly string[] = [`,
    ...values.map((value) => `  '${value}',`),
    '];',
    '',
  ];

  fs.writeFileSync(filePath, lines.join('\n'), 'utf-8');
};
