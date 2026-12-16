import { type UnipileOutgoingAttachment } from 'src/unipile/types/unipile-outgoing-attachment.type';

export const buildUnipileMultipartBody = ({
  fields,
  attachments,
}: {
  fields: [name: string, value: string][];
  attachments: UnipileOutgoingAttachment[];
}): FormData => {
  const formData = new FormData();

  fields.forEach(([name, value]) => formData.append(name, value));

  attachments.forEach(({ content, contentType, filename }, index) => {
    formData.append(
      `attachments[${index}]`,
      new Blob([new Uint8Array(content)], { type: contentType }),
      filename,
    );
  });

  return formData;
};
