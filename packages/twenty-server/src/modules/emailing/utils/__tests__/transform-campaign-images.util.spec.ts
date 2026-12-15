import { transformCampaignImages } from 'src/modules/emailing/utils/transform-campaign-images.util';

const STORED_URL = 'https://crm.example.com/file/email-image/1?token=abc';

describe('transformCampaignImages', () => {
  it('should replace an image nested in columns and keep its other attributes', async () => {
    const buildNodes = (attrs: Record<string, unknown>) => [
      {
        type: 'columns',
        content: [
          {
            type: 'column',
            content: [{ type: 'image', attrs: { alt: 'Cover', ...attrs } }],
          },
        ],
      },
    ];

    expect(
      await transformCampaignImages({
        nodes: buildNodes({ fileId: 'chat-file', src: '' }),
        transformImage: async () => ({ fileId: 'email-file', src: STORED_URL }),
      }),
    ).toEqual(buildNodes({ fileId: 'email-file', src: STORED_URL }));
  });

  it('should replace only the picture addresses inside raw html', async () => {
    const transformImage = jest.fn(async ({ fileId, src }) => ({
      fileId,
      src: src === 'https://old.example.com/a.png?x=1&y=2' ? STORED_URL : src,
    }));

    const [node] = await transformCampaignImages({
      nodes: [
        {
          type: 'html',
          attrs: {
            html: '<a href="https://old.example.com"><img alt="A" src="https://old.example.com/a.png?x=1&amp;y=2" width="600"></a><IMG src=\'https://cdn.example.com/b.png?x=1&amp;y=2\'/>',
          },
        },
      ],
      transformImage,
    });

    expect(node.attrs?.html).toBe(
      `<a href="https://old.example.com"><img alt="A" src="${STORED_URL}" width="600"></a><IMG src='https://cdn.example.com/b.png?x=1&amp;y=2'/>`,
    );
    expect(transformImage).toHaveBeenCalledTimes(2);
  });

  it('should find pictures after a quoted ">" and without quotes', async () => {
    const [node] = await transformCampaignImages({
      nodes: [
        {
          type: 'html',
          attrs: {
            html: '<img alt="Sales > costs" src="https://old.example.com/a.png"><img src=https://old.example.com/b.png?x=1&y=2 width=600>',
          },
        },
      ],
      transformImage: async ({ fileId }) => ({ fileId, src: STORED_URL }),
    });

    expect(node.attrs?.html).toBe(
      `<img alt="Sales > costs" src="${STORED_URL}"><img src="${STORED_URL}" width=600>`,
    );
  });
});
