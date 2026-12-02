import { isUndefined } from '@sniptt/guards';

import { type CodePointRange } from 'src/logic-functions/types/code-point-range.type';

const TABLE_DIRECTORY_OFFSET = 12;
const TABLE_RECORD_SIZE = 16;
const CHARACTER_MAP_TABLE_TAG = 'cmap';
const ENCODING_RECORDS_OFFSET = 4;
const ENCODING_RECORD_SIZE = 8;
const SEGMENTED_COVERAGE_FORMAT = 12;
const SEGMENTED_COVERAGE_GROUPS_OFFSET = 16;
const SEGMENTED_COVERAGE_GROUP_SIZE = 12;

const findCharacterMapTableOffsetOrThrow = (font: Buffer): number => {
  const tableRecordOffset = Array.from(
    { length: font.readUInt16BE(4) },
    (_, index) => TABLE_DIRECTORY_OFFSET + index * TABLE_RECORD_SIZE,
  ).find(
    (offset) =>
      font.toString('latin1', offset, offset + 4) === CHARACTER_MAP_TABLE_TAG,
  );

  if (isUndefined(tableRecordOffset)) {
    throw new Error('font has no character map table');
  }

  return font.readUInt32BE(tableRecordOffset + 8);
};

// Reads the OpenType segmented coverage (format 12) character map, which
// covers code points beyond the BMP that the format 4 map does not
export const parseFontCodePointRangesOrThrow = (
  font: Buffer,
): CodePointRange[] => {
  const characterMapTableOffset = findCharacterMapTableOffsetOrThrow(font);

  const segmentedCoverageOffset = Array.from(
    { length: font.readUInt16BE(characterMapTableOffset + 2) },
    (_, index) =>
      characterMapTableOffset +
      font.readUInt32BE(
        characterMapTableOffset +
          ENCODING_RECORDS_OFFSET +
          index * ENCODING_RECORD_SIZE +
          4,
      ),
  ).find((offset) => font.readUInt16BE(offset) === SEGMENTED_COVERAGE_FORMAT);

  if (isUndefined(segmentedCoverageOffset)) {
    throw new Error('font has no segmented coverage character map');
  }

  return Array.from(
    { length: font.readUInt32BE(segmentedCoverageOffset + 12) },
    (_, index) => {
      const groupOffset =
        segmentedCoverageOffset +
        SEGMENTED_COVERAGE_GROUPS_OFFSET +
        index * SEGMENTED_COVERAGE_GROUP_SIZE;

      return {
        start: font.readUInt32BE(groupOffset),
        end: font.readUInt32BE(groupOffset + 4),
      };
    },
  );
};
