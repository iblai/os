import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import * as icons from '../svg-icons';

describe('svg-icons', () => {
  it.each(Object.entries(icons))(
    '%s renders an svg with the given className',
    (_name, Icon) => {
      const { container } = render(<Icon className="icon-under-test" />);
      const svg = container.querySelector('svg');
      expect(svg).not.toBeNull();
      expect(svg).toHaveClass('icon-under-test');
    },
  );

  it('no longer exports the unused OpenFolderIcon', () => {
    expect(icons).not.toHaveProperty('OpenFolderIcon');
  });
});
