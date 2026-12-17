import { FILE_TEXT_PART_MAX_BYTE_LENGTH } from 'src/engine/core-modules/file-text-extraction/constants/file-text-part-max-byte-length.constant';
import { truncateTextToByteLength } from 'src/engine/core-modules/file-text-extraction/utils/truncate-text-to-byte-length.util';

export class FileTextPartWriter {
  private readonly blocks: string[] = [];
  private remainingByteLength = FILE_TEXT_PART_MAX_BYTE_LENGTH;

  constructor(private readonly separator: string) {}

  tryAppend(block: string): boolean {
    const blockByteLength =
      Buffer.byteLength(block) + this.getSeparatorByteLength();

    if (blockByteLength > this.remainingByteLength) {
      return false;
    }

    this.blocks.push(block);
    this.remainingByteLength -= blockByteLength;

    return true;
  }

  appendTruncated({
    block,
    truncationNote,
  }: {
    block: string;
    truncationNote: string;
  }): void {
    const truncatedBlock = truncateTextToByteLength({
      text: block,
      maxByteLength:
        this.remainingByteLength -
        this.getSeparatorByteLength() -
        Buffer.byteLength(truncationNote),
    });

    this.blocks.push(`${truncatedBlock}${truncationNote}`);
    this.remainingByteLength = 0;
  }

  isEmpty(): boolean {
    return this.blocks.length === 0;
  }

  getText(): string {
    return this.blocks.join(this.separator);
  }

  private getSeparatorByteLength(): number {
    return this.isEmpty() ? 0 : Buffer.byteLength(this.separator);
  }
}
