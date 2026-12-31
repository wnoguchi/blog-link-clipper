export const FORMATS = [
  'simple',
  'blog',
  'markdown',
  'redmine',
  'media',
  'jira',
  'rest',
  'puki',
  'dokuwiki',
  'hatena',
] as const;

export type Format = (typeof FORMATS)[number];

export interface Options {
  targetBlankCheckBox: boolean;
  clipWithListTagCheckBox: boolean;
  noNewlineCheckBox: boolean;
  shorten: boolean;
}

export interface Page {
  title: string;
  url: string;
}

type Formatter = (page: Page, options: Options) => string;

const formatters: Record<Format, Formatter> = {
  simple: ({ title, url }) => `${title}\n${url}`,
  blog: ({ title, url }, { targetBlankCheckBox, clipWithListTagCheckBox }) => {
    const target = targetBlankCheckBox ? ' target="_blank" rel="noopener"' : '';
    const link = `<a href="${url}"${target}>${title}</a>`;
    return clipWithListTagCheckBox ? `<li>${link}</li>` : link;
  },
  markdown: ({ title, url }) => `[${title}](${url})`,
  redmine: ({ title, url }) => `"${title}":${url}`,
  media: ({ title, url }) => `[${url} ${title}]`,
  jira: ({ title, url }) => {
    const escaped = title.replace(/\|/g, '&#124;').replace(/\[/g, '\\[').replace(/\]/g, '\\]');
    return `[${escaped}|${url}]`;
  },
  rest: ({ title, url }) => `\`${title} <${url}>\`_`,
  puki: ({ title, url }) => `[[${title}:${url}]]`,
  dokuwiki: ({ title, url }) => `[[${url}|${title}]]`,
  hatena: ({ url }) => `[${url}:title]`,
};

export function isFormat(value: unknown): value is Format {
  return (FORMATS as readonly unknown[]).includes(value);
}

export function formatLink(format: Format, page: Page, options: Options): string {
  const newline = options.noNewlineCheckBox ? '' : '\n';
  return formatters[format](page, options) + newline;
}
