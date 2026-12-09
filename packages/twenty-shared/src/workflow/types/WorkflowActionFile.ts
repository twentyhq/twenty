// What a logic function workflow action receives for each file of a `files` input
export type WorkflowActionFile = {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  url: string;
};
