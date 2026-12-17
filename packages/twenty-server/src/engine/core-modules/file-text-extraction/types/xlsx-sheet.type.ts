import { type File as ZipEntry } from 'unzipper';

export type XlsxSheet = {
  name: string;
  entry: ZipEntry;
};
