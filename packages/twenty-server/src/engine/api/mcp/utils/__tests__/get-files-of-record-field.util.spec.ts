import { getFilesOfRecordField } from 'src/engine/api/mcp/utils/get-files-of-record-field.util';

describe('getFilesOfRecordField', () => {
  it('should return the files of a FILES field', () => {
    expect(
      getFilesOfRecordField({
        findOneResult: {
          records: [
            { file: [{ fileId: 'file-1', label: 'msa.pdf', url: 'url' }] },
          ],
        },
        fieldName: 'file',
      }),
    ).toEqual([{ fileId: 'file-1', label: 'msa.pdf' }]);
  });

  it('should return null for a field that is not a FILES field', () => {
    expect(
      getFilesOfRecordField({
        findOneResult: { records: [{ name: 'msa.pdf' }] },
        fieldName: 'name',
      }),
    ).toBeNull();
  });

  it('should return null when no record was found', () => {
    expect(
      getFilesOfRecordField({
        findOneResult: { records: [] },
        fieldName: 'file',
      }),
    ).toBeNull();
  });
});
