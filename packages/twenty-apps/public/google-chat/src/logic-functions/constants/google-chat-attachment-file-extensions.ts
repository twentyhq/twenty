// The types the agent model reads natively, keyed to the extensions the server derives them from
export const GOOGLE_CHAT_ATTACHMENT_FILE_EXTENSIONS: ReadonlyMap<
  string,
  readonly string[]
> = new Map([
  ['image/png', ['png']],
  ['image/jpeg', ['jpg', 'jpeg']],
  ['image/gif', ['gif']],
  ['image/webp', ['webp']],
  ['application/pdf', ['pdf']],
]);
