'use client';

import { ALL_LANGUAGES } from '@/lib/languages';
import SearchableSelector from './SearchableSelector';

interface LanguageSelectorProps {
  id: string;
  label: string;
  value: string;
  onChange: (language: string) => void;
}

export default function LanguageSelector({ id, label, value, onChange }: LanguageSelectorProps) {
  return (
    <SearchableSelector
      id={id}
      label={label}
      value={value}
      options={ALL_LANGUAGES}
      onChange={onChange}
      searchPlaceholder="Search languages..."
      emptyText="No matching language found"
    />
  );
}
