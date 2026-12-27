import React from 'react';

interface Props {
  label: string;
  open: boolean;
  onToggle: () => void;
  side: 'left' | 'bottom';
  children: React.ReactNode;
}

/** Panel yang diringkas menjadi bar; isinya muncul saat bar diklik. */
export function CollapseBar({ label, open, onToggle, side, children }: Props) {
  const left = side === 'left';
  return (
    <div className={`flex shrink-0 min-h-0 ${left ? 'flex-row' : 'flex-col'}`}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={`shrink-0 bg-[#16191F] hover:bg-[#1F242C] border-[#2A303B] text-xs cursor-pointer ${
          open ? 'text-[#E5A035]' : 'text-[#8D96A5]'
        } ${left ? 'w-8 border-r py-3 [writing-mode:vertical-rl]' : 'h-8 w-full border-t px-3 text-left'}`}
      >
        {open ? '▾' : '▸'} {label}
      </button>
      {open &&
        (left ? (
          children
        ) : (
          <div className="max-h-[42vh] overflow-y-auto min-h-0 flex flex-col">
            {children}
          </div>
        ))}
    </div>
  );
}
