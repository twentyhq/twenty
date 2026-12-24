export type AircallUtterance = {
  text: string;
  startSeconds: number;
  isExternal: boolean;
  teammateId: number | null;
};
