import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { AgentAvatar } from '@/components/chat/agent-avatar';

describe('AgentAvatar', () => {
  it('shows the agent’s picture when it has one', () => {
    render(<AgentAvatar name="Research" image="https://img.test/a.png" />);
    expect(screen.getByRole('presentation', { hidden: true })).toHaveAttribute(
      'src',
      'https://img.test/a.png',
    );
  });

  it('shows the initial when there is no picture', () => {
    const { container } = render(<AgentAvatar name="Research" />);
    expect(container).toHaveTextContent('R');
    expect(container.querySelector('img')).toBeNull();
  });

  // A broken link must not leave an empty circle.
  it('falls back to the initial when the picture fails to load', () => {
    const { container } = render(
      <AgentAvatar name="Research" image="https://img.test/gone.png" />,
    );
    fireEvent.error(container.querySelector('img') as HTMLImageElement);
    expect(container).toHaveTextContent('R');
    expect(container.querySelector('img')).toBeNull();
  });

  // The previous agent's broken picture says nothing about this one's.
  it('tries again for a different agent', () => {
    const { container, rerender } = render(
      <AgentAvatar name="Research" image="https://img.test/gone.png" />,
    );
    fireEvent.error(container.querySelector('img') as HTMLImageElement);
    rerender(<AgentAvatar name="Finance" image="https://img.test/b.png" />);
    expect(container.querySelector('img')).toHaveAttribute(
      'src',
      'https://img.test/b.png',
    );
  });

  it('stays out of the accessibility tree, since the name is beside it', () => {
    const { container } = render(
      <AgentAvatar name="Research" image="https://img.test/a.png" />,
    );
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  });

  it('copes with an agent that has no name at all', () => {
    const { container } = render(<AgentAvatar />);
    expect(container).toHaveTextContent('?');
  });
});
