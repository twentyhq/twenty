import { isString } from '@sniptt/guards';
import { type Node } from '@tiptap/pm/model';
import { getTipTapFileUrlAttributeName, isDefined } from 'twenty-shared/utils';

export const isUploadingNode = (node: Node) => {
  const fileUrlAttributeName = getTipTapFileUrlAttributeName(node.type.name);

  if (!isDefined(fileUrlAttributeName)) {
    return false;
  }

  const fileUrl = node.attrs[fileUrlAttributeName];

  return isString(fileUrl) && fileUrl.startsWith('blob:');
};
