'use client';

import { useRef, useState } from 'react';
import {
  Bold,
  Italic,
  Strikethrough,
  Underline,
  Link2,
  List,
  ListOrdered,
  Quote,
} from 'lucide-react';

interface RichNotesEditorProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
}

export default function RichNotesEditor({
  id = 'rich-notes-editor',
  value,
  onChange,
  placeholder = 'Add notes',
  ariaLabel = 'Message',
}: RichNotesEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [activeFormats, setActiveFormats] = useState<string[]>([]);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');

  const wrapSelection = (prefix: string, suffix: string, fallbackText: string, formatKey: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = value.slice(start, end);
    const insertText = selected || fallbackText;
    const nextValue = value.slice(0, start) + prefix + insertText + suffix + value.slice(end);
    onChange(nextValue);

    setActiveFormats((prev) =>
      prev.includes(formatKey) ? prev.filter((item) => item !== formatKey) : [...prev, formatKey]
    );

    requestAnimationFrame(() => {
      textarea.focus();
      const cursorStart = start + prefix.length;
      const cursorEnd = cursorStart + insertText.length;
      textarea.setSelectionRange(cursorStart, cursorEnd);
    });
  };

  const prefixLines = (linePrefix: string, formatKey: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const before = value.slice(0, start);
    const selected = value.slice(start, end) || 'Note item';
    const needsLeadingNewline = before.length > 0 && !before.endsWith('\n');
    const lines = selected
      .split('\n')
      .map((line, idx) =>
        linePrefix === '1. ' ? `${idx + 1}. ${line.replace(/^\d+\.\s*/, '')}` : `${linePrefix}${line}`
      )
      .join('\n');

    const inserted = (needsLeadingNewline ? '\n' : '') + lines;
    const nextValue = before + inserted + value.slice(end);
    onChange(nextValue);

    setActiveFormats((prev) =>
      prev.includes(formatKey) ? prev.filter((item) => item !== formatKey) : [...prev, formatKey]
    );

    requestAnimationFrame(() => {
      textarea.focus();
      const nextPos = before.length + inserted.length;
      textarea.setSelectionRange(nextPos, nextPos);
    });
  };

  const handleInsertLink = () => {
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      setShowLinkInput(false);
      return;
    }
    const safeUrl = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    wrapSelection('[', `](${safeUrl})`, 'reference link', 'link');
    setLinkUrl('');
    setShowLinkInput(false);
  };

  const handleToolbarAction = (key: string) => {
    switch (key) {
      case 'bold':
        wrapSelection('**', '**', 'bold text', 'bold');
        break;
      case 'italic':
        wrapSelection('_', '_', 'italic text', 'italic');
        break;
      case 'strike':
        wrapSelection('~~', '~~', 'strikethrough', 'strike');
        break;
      case 'underline':
        wrapSelection('<u>', '</u>', 'underlined', 'underline');
        break;
      case 'link':
        setShowLinkInput((prev) => !prev);
        break;
      case 'ul':
        prefixLines('- ', 'ul');
        break;
      case 'ol':
        prefixLines('1. ', 'ol');
        break;
      case 'quote':
        prefixLines('> ', 'quote');
        break;
    }
  };

  const toolbarItems = [
    { key: 'bold', label: 'Bold', icon: Bold },
    { key: 'italic', label: 'Italic', icon: Italic },
    { key: 'strike', label: 'Strikethrough', icon: Strikethrough },
    { key: 'underline', label: 'Underline', icon: Underline },
    { key: 'link', label: 'Insert link', icon: Link2 },
    { key: 'ul', label: 'Bullet list', icon: List },
    { key: 'ol', label: 'Numbered list', icon: ListOrdered },
    { key: 'quote', label: 'Blockquote', icon: Quote },
  ];

  return (
    <div className="rounded-xl border border-[#e2e2dc] bg-white overflow-hidden transition-colors focus-within:border-[#2e6eb5] focus-within:ring-2 focus-within:ring-[#2e6eb5]/15">
      <div className="flex flex-wrap items-center gap-1 border-b border-[#eeeeea] px-2.5 py-2 bg-white">
        {toolbarItems.map((btn) => {
          const Icon = btn.icon;
          const isActive = activeFormats.includes(btn.key) || (btn.key === 'link' && showLinkInput);
          return (
            <button
              key={btn.key}
              type="button"
              onClick={() => handleToolbarAction(btn.key)}
              aria-label={btn.label}
              title={btn.label}
              className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#f0f4fa] text-[#2e6eb5]'
                  : 'text-[#666660] hover:bg-[#f5f5f2] hover:text-[#1a1a1a]'
              }`}
            >
              <Icon aria-hidden="true" className="w-3.5 h-3.5" strokeWidth={2} />
            </button>
          );
        })}
      </div>

      {showLinkInput && (
        <div className="flex items-center gap-2 px-3 py-2 border-b border-[#eeeeea] bg-[#fafaf8]">
          <label htmlFor={`${id}-link-url`} className="sr-only">
            Reference link URL
          </label>
          <input
            id={`${id}-link-url`}
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleInsertLink();
              }
            }}
            placeholder="https://example.com"
            className="flex-1 rounded-md border border-[#deded8] bg-white px-2.5 py-1 text-sm text-[#1a1a1a] placeholder:text-[#8c8c86] focus:outline-none focus:border-[#2e6eb5]"
          />
          <button
            type="button"
            onClick={handleInsertLink}
            className="px-2.5 py-1 rounded-md bg-[#2e6eb5] text-white text-sm font-medium hover:bg-[#255b99] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Insert
          </button>
          <button
            type="button"
            onClick={() => setShowLinkInput(false)}
            className="px-2 py-1 text-sm text-[#666660] hover:text-[#1a1a1a] cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}

      <label htmlFor={id} className="sr-only">
        {ariaLabel}
      </label>
      <textarea
        id={id}
        ref={textareaRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={4}
        className="block w-full resize-y min-h-[116px] px-3.5 py-3 text-sm leading-relaxed text-[#1a1a1a] placeholder:text-[#8c8c86] bg-white focus:outline-none"
      />
    </div>
  );
}
