/**
 * A line from lib/copy.ts, with any **word** in double stars shown in bold,
 * so the guide's text can stress a word without markup in the copy file.
 */
export function RichText({ text }: { text: string }) {
  return text
    .split(/\*\*(.+?)\*\*/)
    .map((part, i) => (i % 2 === 1 ? <strong key={i}>{part}</strong> : part));
}
