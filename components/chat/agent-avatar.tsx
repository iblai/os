'use client';

import { useEffect, useState } from 'react';

import { cn } from '@/lib/utils';

interface Props {
  name?: string;
  image?: string;
  /** Tailwind size class — the panel header, the dock pill and the picker differ. */
  className?: string;
}

/**
 * An agent's picture wherever a panel shows one.
 *
 * Decorative in every use: the agent's name is always beside it, so a second
 * announcement of the same thing is noise to a screen reader.
 *
 * A plain image rather than the Radix avatar, which only mounts its `<img>`
 * once the file has loaded — that never happens under test, so a picture could
 * break in the app with every test still green. Here a picture that fails to
 * load falls back to the agent's initial, and that is what the tests see.
 */
export function AgentAvatar({ name, image, className }: Props) {
  const letter = (name || '?').trim().charAt(0).toUpperCase() || '?';
  const [broken, setBroken] = useState(false);

  // A different agent gets a fresh try: the previous one's failure says
  // nothing about this one's picture.
  useEffect(() => setBroken(false), [image]);

  const shape = cn(
    'flex shrink-0 items-center justify-center overflow-hidden rounded-full',
    className,
  );

  if (!image || broken) {
    return (
      <span
        aria-hidden="true"
        className={cn(shape, 'bg-blue-600 text-[0.6em] font-bold text-white')}
      >
        {letter}
      </span>
    );
  }

  return (
    <img
      src={image}
      alt=""
      aria-hidden="true"
      onError={() => setBroken(true)}
      className={cn(shape, 'object-cover')}
    />
  );
}
