function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderInline(line: string): string {
  let out = escapeHtml(line);
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  out = out.replace(/~~([^~]+)~~/g, '<del>$1</del>');
  out = out.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>',
  );
  return out;
}

export function renderMarkdownToHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const html: string[] = [];
  let inCodeBlock = false;
  let listType: 'ul' | 'ol' | 'check' | null = null;

  const closeList = () => {
    if (listType === 'ol') {
      html.push('</ol>');
    } else if (listType) {
      html.push('</ul>');
    }
    listType = null;
  };

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      closeList();
      if (!inCodeBlock) {
        inCodeBlock = true;
        html.push('<pre><code>');
      } else {
        inCodeBlock = false;
        html.push('</code></pre>');
      }
      continue;
    }

    if (inCodeBlock) {
      html.push(escapeHtml(line) + '\n');
      continue;
    }

    const headingMatch = /^(#{1,6})\s+(.+)$/.exec(line);
    if (headingMatch) {
      closeList();
      const level = headingMatch[1].length;
      html.push(`<h${level}>${renderInline(headingMatch[2])}</h${level}>`);
      continue;
    }

    if (/^---+$/.test(line.trim())) {
      closeList();
      html.push('<hr />');
      continue;
    }

    const quoteMatch = /^>\s?(.*)$/.exec(line);
    if (quoteMatch) {
      closeList();
      html.push(`<blockquote>${renderInline(quoteMatch[1])}</blockquote>`);
      continue;
    }

    const checkMatch = /^[-*+]\s+\[([ xX])\]\s*(.*)$/.exec(line);
    if (checkMatch) {
      if (listType !== 'check') {
        closeList();
        html.push('<ul class="md-checklist">');
        listType = 'check';
      }
      const checked = checkMatch[1].toLowerCase() === 'x';
      html.push(
        `<li class="md-check-item ${checked ? 'done' : 'open'}"><span class="md-check-box" aria-hidden="true">${checked ? '✓' : ''}</span><span>${renderInline(checkMatch[2])}</span></li>`,
      );
      continue;
    }

    const listMatch = /^[-*+]\s+(.+)$/.exec(line);
    if (listMatch) {
      if (listType !== 'ul') {
        closeList();
        html.push('<ul>');
        listType = 'ul';
      }
      html.push(`<li>${renderInline(listMatch[1])}</li>`);
      continue;
    }

    const orderedMatch = /^\d+\.\s+(.+)$/.exec(line);
    if (orderedMatch) {
      if (listType !== 'ol') {
        closeList();
        html.push('<ol>');
        listType = 'ol';
      }
      html.push(`<li>${renderInline(orderedMatch[1])}</li>`);
      continue;
    }

    closeList();

    if (line.trim() === '') {
      html.push('<div class="md-spacer"></div>');
    } else {
      html.push(`<p>${renderInline(line)}</p>`);
    }
  }

  closeList();
  if (inCodeBlock) {
    html.push('</code></pre>');
  }

  return html.join('\n');
}
