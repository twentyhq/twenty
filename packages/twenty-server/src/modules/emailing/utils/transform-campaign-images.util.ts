import { isNonEmptyString, isString } from '@sniptt/guards';
import {
  type EmailDocumentNode,
  isDefined,
  TIPTAP_NODE_TYPES,
} from 'twenty-shared/utils';

import { HTML_IMAGE_SRC_PATTERN } from 'src/modules/emailing/constants/html-image-src-pattern.constant';
import { type CampaignImage } from 'src/modules/emailing/types/campaign-image.type';
import { decodeHtmlAttributeUrl } from 'src/modules/emailing/utils/decode-html-attribute-url.util';

type CampaignImageTransformer = (
  image: CampaignImage,
) => Promise<CampaignImage>;

const transformHtmlImages = async ({
  html,
  transformImage,
}: {
  html: string;
  transformImage: CampaignImageTransformer;
}): Promise<string> => {
  const imageTags: string[] = [];

  for (const [
    imageTag,
    prefix,
    quote = '"',
    quotedSrc,
    unquotedSrc,
  ] of html.matchAll(HTML_IMAGE_SRC_PATTERN)) {
    const src = decodeHtmlAttributeUrl(quotedSrc ?? unquotedSrc);
    const transformedImage = await transformImage({ fileId: null, src });

    imageTags.push(
      transformedImage.src === src
        ? imageTag
        : `${prefix}${quote}${transformedImage.src}${quote}`,
    );
  }

  return html.replace(
    HTML_IMAGE_SRC_PATTERN,
    (imageTag) => imageTags.shift() ?? imageTag,
  );
};

const transformNode = async ({
  node,
  transformImage,
}: {
  node: EmailDocumentNode;
  transformImage: CampaignImageTransformer;
}): Promise<EmailDocumentNode> => {
  switch (node.type) {
    case TIPTAP_NODE_TYPES.IMAGE: {
      const fileId = node.attrs?.fileId;
      const src = node.attrs?.src;

      return {
        ...node,
        attrs: {
          ...node.attrs,
          ...(await transformImage({
            fileId: isNonEmptyString(fileId) ? fileId : null,
            src: isString(src) ? src : '',
          })),
        },
      };
    }
    case TIPTAP_NODE_TYPES.HTML:
    case TIPTAP_NODE_TYPES.HTML_DOCUMENT: {
      const html = node.attrs?.html;

      if (!isString(html)) {
        return node;
      }

      return {
        ...node,
        attrs: {
          ...node.attrs,
          html: await transformHtmlImages({ html, transformImage }),
        },
      };
    }
    default:
      return {
        ...node,
        ...(isDefined(node.content) && {
          content: await transformCampaignImages({
            nodes: node.content,
            transformImage,
          }),
        }),
      };
  }
};

export const transformCampaignImages = async ({
  nodes,
  transformImage,
}: {
  nodes: EmailDocumentNode[];
  transformImage: CampaignImageTransformer;
}): Promise<EmailDocumentNode[]> => {
  const transformedNodes: EmailDocumentNode[] = [];

  for (const node of nodes) {
    transformedNodes.push(await transformNode({ node, transformImage }));
  }

  return transformedNodes;
};
