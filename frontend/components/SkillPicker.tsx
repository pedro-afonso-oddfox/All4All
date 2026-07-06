'use client';
import { useState, useRef, KeyboardEvent } from 'react';

export const SKILL_CHIPS = [
  'First Aid', 'Medical', 'Surgery', 'Mental Health', 'Nursing', 'Pharmacy',
  'Search & Rescue', 'Firefighting', 'Swift Water Rescue',
  'Construction', 'Engineering', 'Electrical', 'Plumbing', 'Heavy Machinery',
  'Logistics', 'Transport', 'Warehouse',
  'Water & Sanitation', 'Food Distribution', 'Cooking',
  'IT Support', 'Communications', 'Radio Operator',
  'Translation', 'Coordination', 'Project Management',
  'Security', 'Teaching', 'Photography',
];

export default function SkillPicker({
  skills,
  onChange,
}: {
  skills: string[];
  onChange: (s: string[]) => void;
}) {
  const [inputVal, setInputVal] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  function addSkill(skill: string) {
    const trimmed = skill.trim();
    if (trimmed && !skills.map((s) => s.toLowerCase()).includes(trimmed.toLowerCase())) {
      onChange([...skills, trimmed]);
    }
    setInputVal('');
  }

  function removeSkill(skill: string) {
    onChange(skills.filter((s) => s !== skill));
  }

  function handleKey(e: KeyboardEvent<HTMLInputElement>) {
    if ((e.key === 'Enter' || e.key === ',') && inputVal.trim()) {
      e.preventDefault();
      addSkill(inputVal);
    } else if (e.key === 'Backspace' && !inputVal && skills.length) {
      removeSkill(skills[skills.length - 1]);
    }
  }

  const suggestions = SKILL_CHIPS.filter(
    (c) => !skills.map((s) => s.toLowerCase()).includes(c.toLowerCase()),
  );

  return (
    <div>
      {skills.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          {skills.map((s) => (
            <span
              key={s}
              className="flex items-center gap-1 bg-teal-100 text-teal-800 text-xs font-medium px-2 py-1 rounded-full"
            >
              {s}
              <button
                type="button"
                onClick={() => removeSkill(s)}
                className="text-teal-500 hover:text-teal-700 leading-none"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
      <input
        ref={inputRef}
        type="text"
        value={inputVal}
        onChange={(e) => setInputVal(e.target.value)}
        onKeyDown={handleKey}
        onBlur={() => { if (inputVal.trim()) addSkill(inputVal); }}
        placeholder={skills.length === 0 ? 'Type a skill and press Enter, or pick below…' : 'Add another…'}
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
      />
      {suggestions.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {suggestions.slice(0, 16).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => addSkill(c)}
              className="text-xs px-2 py-1 rounded-full border border-gray-200 bg-gray-50 hover:bg-teal-50 hover:border-teal-300 hover:text-teal-700 transition-colors text-gray-600"
            >
              + {c}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
