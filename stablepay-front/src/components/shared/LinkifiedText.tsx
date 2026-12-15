import type { ReactNode } from "react";

// Finds http(s) links in plain text. Other schemes (javascript:, data:) never become links.
const URL_PATTERN = /https?:\/\/[^\s<>"']+/g;
// Punctuation that usually ends a sentence rather than belonging to the link.
const TRAILING_PUNCTUATION = /[.,;:!?)\]]+$/;

type LinkifiedTextProps = {
  text: string;
  className?: string;
};

/** Returns user text as-is, but with http(s) links turned into links that open in a new tab. */
export function linkify(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  let last = 0;

  for (const match of text.matchAll(URL_PATTERN)) {
    const start = match.index;
    const url = match[0].replace(TRAILING_PUNCTUATION, "");
    if (start > last) parts.push(text.slice(last, start));
    parts.push(
      <a
        key={start}
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-blue-700 underline underline-offset-2 hover:text-blue-900"
      >
        {url}
      </a>,
    );
    last = start + url.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

/** A paragraph of user text with clickable links. */
export function LinkifiedText({ text, className }: LinkifiedTextProps) {
  return <p className={className}>{linkify(text)}</p>;
}
