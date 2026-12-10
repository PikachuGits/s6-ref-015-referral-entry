/**
 * 极简 Markdown -> rich-text nodes 转换。
 *
 * 只服务规则页的 summary_md：标题、段落、无序/有序列表、引用、粗体。
 * 输出结构固定（只产生结构标签，不解析任何 HTML 属性），因此接口回传的 md
 * 即使被篡改也不会注入脚本或外链——不需要也不允许引入外部渲染服务。
 */

export interface RichTextTextNode {
  type: 'text';
  text: string;
}

export interface RichTextElementNode {
  name: string;
  attrs?: Record<string, string>;
  children?: Array<RichTextElementNode | RichTextTextNode>;
}

export type RichTextNode = RichTextElementNode;

type InlineNode = RichTextElementNode | RichTextTextNode;

/** 行内只处理 **粗体**，其余按纯文本转义为 text 节点。 */
export function parseInline(text: string): InlineNode[] {
  const source = String(text || '');
  const parts = source.split('**');
  const nodes: InlineNode[] = [];
  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i];
    if (!part) {
      continue;
    }
    if (i % 2 === 1) {
      nodes.push({ name: 'strong', attrs: { class: 'md-strong' }, children: [{ type: 'text', text: part }] });
    } else {
      nodes.push({ type: 'text', text: part });
    }
  }
  if (!nodes.length) {
    nodes.push({ type: 'text', text: '' });
  }
  return nodes;
}

function element(name: string, className: string, text: string): RichTextElementNode {
  return { name, attrs: { class: className }, children: parseInline(text) };
}

export function markdownToNodes(md: string): RichTextNode[] {
  const nodes: RichTextNode[] = [];
  const lines = String(md || '').split(/\r?\n/);
  let orderedIndex = 0;

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      orderedIndex = 0;
      continue;
    }
    if (/^#\s+/.test(line)) {
      nodes.push(element('h2', 'md-h1', line.replace(/^#\s+/, '')));
      continue;
    }
    if (/^##\s+/.test(line)) {
      nodes.push(element('h3', 'md-h2', line.replace(/^##\s+/, '')));
      continue;
    }
    if (/^###\s+/.test(line)) {
      nodes.push(element('h4', 'md-h3', line.replace(/^###\s+/, '')));
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      nodes.push(element('div', 'md-li', '• ' + line.replace(/^[-*]\s+/, '')));
      continue;
    }
    const ordered = line.match(/^(\d+)[.)]\s+(.*)$/);
    if (ordered) {
      orderedIndex += 1;
      nodes.push(element('div', 'md-li md-li-ordered', orderedIndex + '. ' + ordered[2]));
      continue;
    }
    if (/^>\s?/.test(line)) {
      nodes.push(element('blockquote', 'md-quote', line.replace(/^>\s?/, '')));
      continue;
    }
    orderedIndex = 0;
    nodes.push(element('p', 'md-p', line));
  }

  return nodes;
}
