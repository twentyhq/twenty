import { isHtmlDocument } from 'src/engine/utils/is-html-document.util';

describe('isHtmlDocument', () => {
  it.each([
    '<!DOCTYPE html><html></html>',
    '\n  <!doctype html>\n<html lang=en>',
    '<html lang=en><title>Error</title></html>',
  ])('should detect %j as an HTML document', (value) => {
    expect(isHtmlDocument(value)).toBe(true);
  });

  it.each([
    'Bad Gateway',
    '{"error":"invalid_grant"}',
    '<htmlish>',
    '',
    undefined,
    {},
  ])('should not detect %j as an HTML document', (value) => {
    expect(isHtmlDocument(value)).toBe(false);
  });
});
