const HTML_ESCAPE: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => HTML_ESCAPE[char] ?? char);
}

function safeUrl(raw: string): string | null {
  const url = raw.trim();
  if (!url) return null;
  if (/^(https?:|mailto:|tel:)/i.test(url)) return url;
  if (url.startsWith('/') || url.startsWith('./') || url.startsWith('../') || url.startsWith('#')) {
    return url;
  }
  return null;
}

function renderInline(raw: string): string {
  let html = escapeHtml(raw);
  const codeSpans: string[] = [];

  html = html.replace(/`([^`]+)`/g, (_match, code: string) => {
    const index = codeSpans.push(code) - 1;
    return `\u0000CODE${index}\u0000`;
  });

  html = html.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (match, alt: string, url: string) => {
    const target = safeUrl(url);
    if (!target) return match;
    return `<img src="${escapeHtml(target)}" alt="${alt}" loading="lazy" />`;
  });

  html = html.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (match, label: string, url: string) => {
    const target = safeUrl(url);
    if (!target) return match;
    const external = /^https?:/i.test(target);
    return `<a href="${escapeHtml(target)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${label}</a>`;
  });

  html = html.replace(
    /\[([^\]]+)\]\{([^}]+)\}/g,
    (_match, label: string, hint: string) =>
      `<span class="md-hint" data-hint="${hint}" tabindex="0">${label}</span>`,
  );

  html = html.replace(
    /\{([^{}|]+)\|([^{}]+)\}/g,
    (_match, base: string, ruby: string) => `<ruby>${base}<rt>${ruby}</rt></ruby>`,
  );

  html = html.replace(
    /\|\|([^|\n]+)\|\|/g,
    (_match, text: string) => `<span class="md-spoiler" tabindex="0">${text}</span>`,
  );

  html = html
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/__([^_]+)__/g, '<strong>$1</strong>')
    .replace(/~~([^~]+)~~/g, '<del>$1</del>')
    .replace(/\*([^*\n]+)\*/g, '<em>$1</em>')
    .replace(/_([^_\n]+)_/g, '<em>$1</em>');

  html = html.replace(/\u0000CODE(\d+)\u0000/g, (_match, index: string) => {
    return `<code>${codeSpans[Number(index)] ?? ''}</code>`;
  });

  return html;
}

function isBlockStart(line: string): boolean {
  const value = line.trimStart();
  return (
    /^#{1,6}\s+/.test(value) ||
    /^```/.test(value) ||
    /^>\s?/.test(value) ||
    /^[-*+]\s+/.test(value) ||
    /^\d+[.)]\s+/.test(value) ||
    /^(-{3,}|\*{3,}|_{3,})\s*$/.test(value)
  );
}

export function renderMarkdown(markdown: string): string {
  if (!markdown) return '';
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const output: string[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    const trimmed = line.trim();

    if (!trimmed) {
      index += 1;
      continue;
    }

    const fence = /^```([\w-]*)\s*$/.exec(trimmed);
    if (fence) {
      index += 1;
      const codeLines: string[] = [];
      while (index < lines.length && !/^```\s*$/.test(lines[index].trim())) {
        codeLines.push(lines[index]);
        index += 1;
      }
      if (index < lines.length) index += 1;
      if (fence[1].toLowerCase() === 'chart') {
        const raw = codeLines.join('\n').trim();
        try {
          const payload = JSON.parse(raw);
          output.push(`<div class="md-chart" data-chart="${escapeHtml(JSON.stringify(payload))}"></div>`);
        } catch {
          output.push('<div class="md-chart md-chart-error">Chart 配置解析失败，请检查 JSON 格式。</div>');
        }
        continue;
      }
      const className = fence[1] ? ` class="language-${escapeHtml(fence[1])}"` : '';
      output.push(`<pre><code${className}>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
      continue;
    }

    if (/^:::columns\b/.test(trimmed)) {
      const colsMatch = /^:::columns(?:\s+(\d+))?/.exec(trimmed);
      const cols = Math.min(3, Math.max(2, Number(colsMatch?.[1]) || 2));
      index += 1;
      const columns: string[] = [];
      while (index < lines.length) {
        const blockLine = lines[index].trim();
        if (blockLine === ':::') {
          index += 1;
          break;
        }
        if (/^:::column\b/.test(blockLine)) {
          index += 1;
          const columnLines: string[] = [];
          while (index < lines.length && lines[index].trim() !== ':::') {
            columnLines.push(lines[index]);
            index += 1;
          }
          if (index < lines.length) index += 1;
          columns.push(renderMarkdown(columnLines.join('\n')));
          continue;
        }
        index += 1;
      }
      if (columns.length > 0) {
        output.push(
          `<div class="md-columns" data-cols="${cols}">${columns
            .map((column) => `<div class="md-column">${column}</div>`)
            .join('')}</div>`,
        );
      }
      continue;
    }

    const heading = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(trimmed);
    if (heading) {
      const depth = heading[1].length;
      const tag = depth <= 2 ? 2 : depth === 3 ? 3 : 4;
      output.push(`<h${tag}>${renderInline(heading[2])}</h${tag}>`);
      index += 1;
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(trimmed)) {
      output.push('<hr />');
      index += 1;
      continue;
    }

    if (/^>\s?/.test(trimmed)) {
      const quoteLines: string[] = [];
      while (index < lines.length && /^>\s?/.test(lines[index].trimStart())) {
        quoteLines.push(renderInline(lines[index].trimStart().replace(/^>\s?/, '')));
        index += 1;
      }
      output.push(`<blockquote><p>${quoteLines.join('<br />')}</p></blockquote>`);
      continue;
    }

    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (index < lines.length && /^[-*+]\s+/.test(lines[index].trimStart())) {
        items.push(renderInline(lines[index].trimStart().replace(/^[-*+]\s+/, '')));
        index += 1;
      }
      output.push(`<ul>${items.map((item) => `<li>${item}</li>`).join('')}</ul>`);
      continue;
    }

    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (index < lines.length && /^\d+[.)]\s+/.test(lines[index].trimStart())) {
        items.push(renderInline(lines[index].trimStart().replace(/^\d+[.)]\s+/, '')));
        index += 1;
      }
      output.push(`<ol>${items.map((item) => `<li>${item}</li>`).join('')}</ol>`);
      continue;
    }

    const paragraphLines: string[] = [];
    while (index < lines.length && lines[index].trim() && (paragraphLines.length === 0 || !isBlockStart(lines[index]))) {
      paragraphLines.push(renderInline(lines[index].trim()));
      index += 1;
    }
    if (paragraphLines.length === 0) {
      paragraphLines.push(renderInline(trimmed));
      index += 1;
    }
    output.push(`<p>${paragraphLines.join('<br />')}</p>`);
  }

  return output.join('\n');
}

const CJK_RANGE = '\\u3400-\\u4dbf\\u4e00-\\u9fff\\uf900-\\ufaff';
const CJK_LATIN = new RegExp(`([${CJK_RANGE}])([A-Za-z0-9])`, 'g');
const LATIN_CJK = new RegExp(`([A-Za-z0-9])([${CJK_RANGE}])`, 'g');

function panguInline(text: string): string {
  return text.replace(CJK_LATIN, '$1 $2').replace(LATIN_CJK, '$1 $2');
}

export function panguSpacing(markdown: string): string {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  let inFence = false;
  return lines
    .map((line) => {
      if (/^\s*```/.test(line)) {
        inFence = !inFence;
        return line;
      }
      if (inFence) return line;
      return line
        .split(/(`[^`]*`)/g)
        .map((part, index) => (index % 2 === 1 ? part : panguInline(part)))
        .join('');
    })
    .join('\n');
}
