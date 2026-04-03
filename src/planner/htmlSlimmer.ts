const SCRIPT_STYLE_PATTERN = /<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi;
const MULTISPACE_PATTERN = /\s+/g;

export function slimHtml(html: string, maxChars: number): string {
  const withoutScriptAndStyle = html.replace(SCRIPT_STYLE_PATTERN, " ");
  const collapsed = withoutScriptAndStyle.replace(MULTISPACE_PATTERN, " ").trim();
  if (collapsed.length <= maxChars) {
    return collapsed;
  }

  return `${collapsed.slice(0, maxChars)}...<truncated>`;
}
