'use client';

import { useEffect, useState } from 'react';
import { isMuted, play, setMuted, unlockAudio } from '@/lib/sfx';

export function SoundToggle({ className = '' }: { className?: string }) {
  const [on, setOn] = useState(true);

  useEffect(() => { setOn(!isMuted()); }, []);

  const toggle = () => {
    unlockAudio();
    const next = !on;
    setOn(next);
    setMuted(!next);
    if (next) play('click');
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? 'Sound on' : 'Sound off'}
      title={on ? 'Sound on' : 'Sound off'}
      className={`inline-flex items-center gap-1.5 rounded-lg border border-line bg-raise px-2 py-1 text-[12px] text-mute transition-colors hover:text-text hover:border-[#3a3a3d] cursor-pointer ${className}`}
    >
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M2.5 6v4h2.6L8.5 12.5v-9L5.1 6H2.5Z" />
        {on ? (
          <>
            <path d="M10.8 6.2a2.6 2.6 0 0 1 0 3.6" />
            <path d="M12.6 4.4a5.2 5.2 0 0 1 0 7.2" />
          </>
        ) : (
          <path d="M11 6.2l3 3.6M14 6.2l-3 3.6" />
        )}
      </svg>
      <span>{on ? 'Sound on' : 'Sound off'}</span>
    </button>
  );
}
