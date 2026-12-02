const TLS_RECORD_HEADER_LENGTH = 5;
const TLS_MAX_RECORD_PAYLOAD_LENGTH = 16_384;
const TLS_HANDSHAKE_RECORD_TYPE = 0x16;
const TLS_CLIENT_HELLO_HANDSHAKE_TYPE = 0x01;
const TLS_SERVER_NAME_EXTENSION_TYPE = 0x0000;
const TLS_HOST_NAME_TYPE = 0x00;
const CLIENT_HELLO_VERSION_AND_RANDOM_LENGTH = 34;

export type TlsServerNameReadResult =
  | { status: 'incomplete' }
  | { status: 'invalid' }
  | { status: 'complete'; serverName: string | null };

const INVALID: TlsServerNameReadResult = { status: 'invalid' };

const readServerNameExtension = (
  extension: Buffer,
): TlsServerNameReadResult => {
  if (extension.length < 2) {
    return INVALID;
  }

  const listEnd = Math.min(2 + extension.readUInt16BE(0), extension.length);

  for (let offset = 2; offset + 3 <= listEnd;) {
    const nameType = extension[offset];
    const nameLength = extension.readUInt16BE(offset + 1);
    const nameStart = offset + 3;

    if (nameStart + nameLength > listEnd) {
      return INVALID;
    }

    if (nameType === TLS_HOST_NAME_TYPE) {
      return {
        status: 'complete',
        serverName: extension.toString(
          'latin1',
          nameStart,
          nameStart + nameLength,
        ),
      };
    }

    offset = nameStart + nameLength;
  }

  return INVALID;
};

// Reads the SNI of the ClientHello at the start of a TLS connection (RFC 8446 4.1.2, RFC 6066 3).
export const readTlsServerName = (data: Buffer): TlsServerNameReadResult => {
  if (data.length < TLS_RECORD_HEADER_LENGTH) {
    return { status: 'incomplete' };
  }

  const recordLength = data.readUInt16BE(3);

  if (
    data[0] !== TLS_HANDSHAKE_RECORD_TYPE ||
    recordLength > TLS_MAX_RECORD_PAYLOAD_LENGTH
  ) {
    return INVALID;
  }

  if (data.length < TLS_RECORD_HEADER_LENGTH + recordLength) {
    return { status: 'incomplete' };
  }

  const record = data.subarray(
    TLS_RECORD_HEADER_LENGTH,
    TLS_RECORD_HEADER_LENGTH + recordLength,
  );

  // A ClientHello split across records is legal but not sent by mainstream clients, so it is refused.
  if (
    record.length < 4 ||
    record[0] !== TLS_CLIENT_HELLO_HANDSHAKE_TYPE ||
    4 + record.readUIntBE(1, 3) > record.length
  ) {
    return INVALID;
  }

  const clientHelloEnd = 4 + record.readUIntBE(1, 3);
  let offset = 4 + CLIENT_HELLO_VERSION_AND_RANDOM_LENGTH;

  const skipVector = (lengthBytes: 1 | 2): boolean => {
    if (offset + lengthBytes > clientHelloEnd) {
      return false;
    }

    offset += lengthBytes + record.readUIntBE(offset, lengthBytes);

    return offset <= clientHelloEnd;
  };

  if (!skipVector(1) || !skipVector(2) || !skipVector(1)) {
    return INVALID;
  }

  if (offset === clientHelloEnd) {
    return { status: 'complete', serverName: null };
  }

  if (offset + 2 > clientHelloEnd) {
    return INVALID;
  }

  const extensionsEnd = offset + 2 + record.readUInt16BE(offset);

  if (extensionsEnd > clientHelloEnd) {
    return INVALID;
  }

  for (offset += 2; offset + 4 <= extensionsEnd;) {
    const extensionType = record.readUInt16BE(offset);
    const extensionStart = offset + 4;
    const extensionEnd = extensionStart + record.readUInt16BE(offset + 2);

    if (extensionEnd > extensionsEnd) {
      return INVALID;
    }

    if (extensionType === TLS_SERVER_NAME_EXTENSION_TYPE) {
      return readServerNameExtension(
        record.subarray(extensionStart, extensionEnd),
      );
    }

    offset = extensionEnd;
  }

  return { status: 'complete', serverName: null };
};
