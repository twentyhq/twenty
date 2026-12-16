export type EmailHtmlInsertionTarget = {
  html: string;
  insertAtCursor: (text: string) => void;
};
