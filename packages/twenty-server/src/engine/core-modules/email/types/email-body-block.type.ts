export type EmailBodyBlock =
  | { type: 'text'; markdown: string }
  | { type: 'image'; src: string; alt?: string };
