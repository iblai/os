import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MessagePreview } from '../message-preview';
import type { ArtifactVersion } from '@iblai/iblai-js/web-utils';
import type { CanvasOpenPayload } from '../types';

// Mock Markdown component
vi.mock('@/components/markdown', () => ({
  default: ({ children }: { children: string }) => (
    <div data-testid="markdown-content">{children}</div>
  ),
}));

// The installed SDK copy predates isCodeFile / describeTextFile. Until it has
// them, these stand-ins apply the SDK's rule to the kinds of file the cases
// below use; the SDK's own take over as soon as the package exports them.
vi.mock('@iblai/iblai-js/web-containers', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();

  type FileInfo = {
    isBinary?: boolean | null;
    fileExtension?: string | null;
    title?: string | null;
  };
  const codeKinds: Record<string, string> = {
    py: 'Python',
    ts: 'TypeScript',
    json: 'JSON',
  };
  const wholeNames: Record<string, string> = { dockerfile: 'Dockerfile' };
  const neverAFileView = /^(svg|html?|pdf|zip|xlsx|md|markdown|csv|tsv)$/;
  const placeholder = /^(txt|text)?$/;

  const extensionOf = (fileExtension?: string | null) =>
    (fileExtension ?? '').trim().toLowerCase().replace(/^\.+/, '');
  const fileNameOf = (title?: string | null) =>
    (title ?? '').split(/[\\/]/).pop()!.trim().toLowerCase();
  const suffixOf = (name: string) =>
    /\s/.test(name) ? '' : (/\.([a-z0-9]+)$/.exec(name)?.[1] ?? '');

  const isCodeFile = (info: FileInfo): boolean => {
    if (info.isBinary === true) return false;
    const extension = extensionOf(info.fileExtension);
    if (neverAFileView.test(extension)) return false;
    if (!placeholder.test(extension)) return extension in codeKinds;
    const name = fileNameOf(info.title);
    return name in wholeNames || suffixOf(name) in codeKinds;
  };

  const describeTextFile = (info: FileInfo) => {
    const name = fileNameOf(info.title);
    if (name in wholeNames) {
      return { language: 'text', label: wholeNames[name], wholeName: true };
    }
    const extension = extensionOf(info.fileExtension);
    const kind = placeholder.test(extension) ? suffixOf(name) : extension;
    return {
      language: 'text',
      label: codeKinds[kind] ?? (extension.toUpperCase() || 'Text'),
    };
  };

  return {
    ...actual,
    isCodeFile: actual.isCodeFile ?? isCodeFile,
    describeTextFile: actual.describeTextFile ?? describeTextFile,
  };
});

// Mock CanvasMessagePreview component
vi.mock('../canvas-message-preview', () => ({
  CanvasMessagePreview: ({
    title,
    content,
    previewText,
    fileLabel,
    payload,
    onOpenCanvas,
    isStreaming,
    isBinary,
  }: {
    title: string;
    content: string;
    previewText?: string;
    fileLabel?: string;
    payload: CanvasOpenPayload;
    onOpenCanvas?: (payload: CanvasOpenPayload) => void;
    isStreaming?: boolean;
    isBinary?: boolean;
  }) => (
    <div data-testid="canvas-message-preview">
      <span data-testid="canvas-title">{title}</span>
      <span data-testid="canvas-content">{content}</span>
      <span data-testid="canvas-preview-text">{previewText}</span>
      {fileLabel !== undefined && (
        <span data-testid="canvas-file-label">{fileLabel}</span>
      )}
      <span data-testid="canvas-streaming">{String(isStreaming)}</span>
      <span data-testid="canvas-is-binary">{String(isBinary)}</span>
      <button
        data-testid="canvas-open-btn"
        onClick={() => onOpenCanvas?.(payload)}
      >
        Open
      </button>
    </div>
  ),
}));

describe('MessagePreview', () => {
  const mockOnOpenCanvas = vi.fn();

  const createArtifactVersion = (
    overrides: Partial<ArtifactVersion> = {},
  ): ArtifactVersion => ({
    id: 1,
    artifact: {
      id: 100,
      title: 'Test Artifact',
      content: 'Artifact content',
      file_extension: 'md',
      version_count: 1,
      current_version_number: 1,
      date_created: new Date().toISOString(),
      date_updated: new Date().toISOString(),
    },
    title: 'Test Artifact',
    content: 'Artifact content',
    is_current: true,
    version_number: 1,
    date_created: new Date().toISOString(),
    ...overrides,
  });

  // A text artifact as the API sends it: the flag off and its text in `content`.
  const createTextVersion = (
    title: string,
    fileExtension: string,
    text: string,
    overrides: Partial<ArtifactVersion> = {},
  ): ArtifactVersion =>
    createArtifactVersion({
      id: 7,
      title,
      content: text,
      artifact: {
        id: 700,
        title,
        content: text,
        file_extension: fileExtension,
        version_count: 1,
        current_version_number: 1,
        date_created: new Date().toISOString(),
        date_updated: new Date().toISOString(),
        ...({ is_binary: false, mime_type: '' } as object),
      } as ArtifactVersion['artifact'],
      ...overrides,
    });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    // Clean up any event listeners
    vi.restoreAllMocks();
  });

  describe('rendering without artifact versions', () => {
    it('should render plain markdown content when no artifact versions', () => {
      render(
        <MessagePreview
          content="# Hello World"
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      expect(screen.getByTestId('markdown-content')).toHaveTextContent(
        '# Hello World',
      );
    });

    it('should render Markdown component for content', () => {
      render(
        <MessagePreview
          content="Some **bold** text"
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      expect(screen.getByTestId('markdown-content')).toBeInTheDocument();
    });

    it('should handle empty content', () => {
      render(<MessagePreview content="" onOpenCanvas={mockOnOpenCanvas} />);

      expect(screen.getByTestId('markdown-content')).toBeInTheDocument();
    });
  });

  describe('rendering with artifact versions', () => {
    it('should render CanvasMessagePreview when artifact versions exist', () => {
      const artifactVersions = [createArtifactVersion()];

      render(
        <MessagePreview
          content="Message content"
          artifactVersions={artifactVersions}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      expect(screen.getByTestId('canvas-message-preview')).toBeInTheDocument();
    });

    it('should display artifact title', () => {
      const artifactVersions = [
        createArtifactVersion({ title: 'Custom Artifact Title' }),
      ];

      render(
        <MessagePreview
          content="Content"
          artifactVersions={artifactVersions}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      expect(screen.getByTestId('canvas-title')).toHaveTextContent(
        'Custom Artifact Title',
      );
    });

    it('should use artifact.title as fallback when version title is missing', () => {
      const artifactVersions = [
        createArtifactVersion({
          title: undefined as any,
          artifact: {
            id: 100,
            title: 'Artifact Level Title',
            content: 'Content',
            file_extension: 'md',
            version_count: 1,
            current_version_number: 1,
            date_created: new Date().toISOString(),
            date_updated: new Date().toISOString(),
          },
        }),
      ];

      render(
        <MessagePreview
          content="Content"
          artifactVersions={artifactVersions}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      // Should fall back to artifact.title
      expect(screen.getByTestId('canvas-title')).toHaveTextContent(
        'Artifact Level Title',
      );
    });

    it('should show "Untitled Artifact" when no title is available', () => {
      const artifactVersions = [
        createArtifactVersion({
          title: undefined as any,
          artifact: {
            id: 100,
            title: undefined as any,
            content: 'Content',
            file_extension: 'md',
            version_count: 1,
            current_version_number: 1,
            date_created: new Date().toISOString(),
            date_updated: new Date().toISOString(),
          },
        }),
      ];

      render(
        <MessagePreview
          content="Content"
          artifactVersions={artifactVersions}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      expect(screen.getByTestId('canvas-title')).toHaveTextContent(
        'Untitled Artifact',
      );
    });
  });

  describe('current version selection', () => {
    it('should use is_current version when available', () => {
      const artifactVersions = [
        createArtifactVersion({
          id: 1,
          is_current: false,
          version_number: 1,
          title: 'Old Version',
        }),
        createArtifactVersion({
          id: 2,
          is_current: true,
          version_number: 2,
          title: 'Current Version',
        }),
      ];

      render(
        <MessagePreview
          content="Content"
          artifactVersions={artifactVersions}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      expect(screen.getByTestId('canvas-title')).toHaveTextContent(
        'Current Version',
      );
    });

    it('should use highest version number when no is_current', () => {
      const artifactVersions = [
        createArtifactVersion({
          id: 1,
          is_current: false,
          version_number: 1,
          title: 'Title V1',
        }),
        createArtifactVersion({
          id: 2,
          is_current: false,
          version_number: 3,
          title: 'Title V3',
        }),
        createArtifactVersion({
          id: 3,
          is_current: false,
          version_number: 2,
          title: 'Title V2',
        }),
      ];

      render(
        <MessagePreview
          content="Content"
          artifactVersions={artifactVersions}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      // When no is_current, renders as a simple button with the title and version number
      // The highest version (3) is selected
      expect(screen.getByText('Title V3')).toBeInTheDocument();
      expect(screen.getByText('Version 3')).toBeInTheDocument();
    });

    it('should fallback to first version when no is_current and getCurrentArtifactVersion returns null', () => {
      const artifactVersions = [
        createArtifactVersion({
          id: 1,
          is_current: false,
          version_number: 1,
          title: 'First Version Title',
        }),
      ];

      render(
        <MessagePreview
          content="Content"
          artifactVersions={artifactVersions}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      // When no is_current, renders as a simple button
      expect(screen.getByText('First Version Title')).toBeInTheDocument();
    });
  });

  describe('streaming state', () => {
    it('should show streaming state when streamingArtifactId matches', () => {
      const artifactVersions = [
        createArtifactVersion({
          artifact: {
            id: 123,
            title: 'Streaming Artifact',
            content: 'Content',
            file_extension: 'md',
            version_count: 1,
            current_version_number: 1,
            date_created: new Date().toISOString(),
            date_updated: new Date().toISOString(),
          },
        }),
      ];

      render(
        <MessagePreview
          content="Content"
          artifactVersions={artifactVersions}
          streamingArtifactId={123}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      expect(screen.getByTestId('canvas-streaming')).toHaveTextContent('true');
    });

    it('should not show streaming state when streamingArtifactId does not match', () => {
      const artifactVersions = [
        createArtifactVersion({
          artifact: {
            id: 123,
            title: 'Artifact',
            content: 'Content',
            file_extension: 'md',
            version_count: 1,
            current_version_number: 1,
            date_created: new Date().toISOString(),
            date_updated: new Date().toISOString(),
          },
        }),
      ];

      render(
        <MessagePreview
          content="Content"
          artifactVersions={artifactVersions}
          streamingArtifactId={456}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      expect(screen.getByTestId('canvas-streaming')).toHaveTextContent('false');
    });

    it('should not show streaming when streamingArtifactId is undefined', () => {
      const artifactVersions = [createArtifactVersion()];

      render(
        <MessagePreview
          content="Content"
          artifactVersions={artifactVersions}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      expect(screen.getByTestId('canvas-streaming')).toHaveTextContent('false');
    });
  });

  describe('onOpenCanvas callback', () => {
    it('should call onOpenCanvas with correct payload', () => {
      const artifactVersions = [
        createArtifactVersion({
          artifact: {
            id: 100,
            title: 'Test Artifact',
            content: 'Artifact content',
            file_extension: 'md',
            version_count: 1,
            current_version_number: 1,
            username: 'test-user',
            session_id: 'session-123',
            date_created: new Date().toISOString(),
            date_updated: new Date().toISOString(),
          },
          version_number: 1,
        }),
      ];

      render(
        <MessagePreview
          content="Content"
          artifactVersions={artifactVersions}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      fireEvent.click(screen.getByTestId('canvas-open-btn'));

      expect(mockOnOpenCanvas).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Test Artifact',
          artifactId: 100,
          fileExtension: 'md',
        }),
      );
    });

    it('should call onOpenCanvas from non-current version button', () => {
      const artifactVersions = [
        createArtifactVersion({
          is_current: false,
          version_number: 1,
        }),
      ];

      render(
        <MessagePreview
          content="Content"
          artifactVersions={artifactVersions}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      // Non-current version renders as a button instead of CanvasMessagePreview
      const button = screen.getByRole('button');
      fireEvent.click(button);

      expect(mockOnOpenCanvas).toHaveBeenCalled();
    });
  });

  describe('tool type determination', () => {
    it('should set toolType to "code" for code file extensions', () => {
      // Test with a single code extension to avoid multiple renders
      const artifactVersions = [
        createArtifactVersion({
          artifact: {
            id: 100,
            title: 'Code File',
            content: 'code',
            file_extension: 'py',
            version_count: 1,
            current_version_number: 1,
            date_created: new Date().toISOString(),
            date_updated: new Date().toISOString(),
          },
        }),
      ];

      render(
        <MessagePreview
          content="Content"
          artifactVersions={artifactVersions}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      fireEvent.click(screen.getByTestId('canvas-open-btn'));

      expect(mockOnOpenCanvas).toHaveBeenCalledWith(
        expect.objectContaining({
          toolType: 'code',
        }),
      );
    });

    it('should set toolType to "code" for typescript extensions', () => {
      const artifactVersions = [
        createArtifactVersion({
          artifact: {
            id: 100,
            title: 'Code File',
            content: 'code',
            file_extension: 'ts',
            version_count: 1,
            current_version_number: 1,
            date_created: new Date().toISOString(),
            date_updated: new Date().toISOString(),
          },
        }),
      ];

      render(
        <MessagePreview
          content="Content"
          artifactVersions={artifactVersions}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      fireEvent.click(screen.getByTestId('canvas-open-btn'));

      expect(mockOnOpenCanvas).toHaveBeenCalledWith(
        expect.objectContaining({
          toolType: 'code',
        }),
      );
    });

    it('should set toolType to "canvas" for non-code file extensions', () => {
      const artifactVersions = [
        createArtifactVersion({
          artifact: {
            id: 100,
            title: 'Document',
            content: 'doc',
            file_extension: 'md',
            version_count: 1,
            current_version_number: 1,
            date_created: new Date().toISOString(),
            date_updated: new Date().toISOString(),
          },
        }),
      ];

      render(
        <MessagePreview
          content="Content"
          artifactVersions={artifactVersions}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      fireEvent.click(screen.getByTestId('canvas-open-btn'));

      expect(mockOnOpenCanvas).toHaveBeenCalledWith(
        expect.objectContaining({
          toolType: 'canvas',
        }),
      );
    });

    it('should default to "canvas" when no file extension', () => {
      const artifactVersions = [
        createArtifactVersion({
          artifact: {
            id: 100,
            title: 'No Extension',
            content: 'content',
            file_extension: undefined as any,
            version_count: 1,
            current_version_number: 1,
            date_created: new Date().toISOString(),
            date_updated: new Date().toISOString(),
          },
        }),
      ];

      render(
        <MessagePreview
          content="Content"
          artifactVersions={artifactVersions}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      fireEvent.click(screen.getByTestId('canvas-open-btn'));

      expect(mockOnOpenCanvas).toHaveBeenCalledWith(
        expect.objectContaining({
          toolType: 'canvas',
        }),
      );
    });
  });

  describe('content rendering alongside artifact', () => {
    it('should render both content and artifact preview', () => {
      const artifactVersions = [createArtifactVersion()];

      render(
        <MessagePreview
          content="Some text content"
          artifactVersions={artifactVersions}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      expect(screen.getByTestId('markdown-content')).toHaveTextContent(
        'Some text content',
      );
      expect(screen.getByTestId('canvas-message-preview')).toBeInTheDocument();
    });

    it('should not render content section when content is empty', () => {
      const artifactVersions = [createArtifactVersion()];

      render(
        <MessagePreview
          content=""
          artifactVersions={artifactVersions}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      expect(screen.queryByTestId('markdown-content')).not.toBeInTheDocument();
      expect(screen.getByTestId('canvas-message-preview')).toBeInTheDocument();
    });

    it('should not render content section when content is only whitespace', () => {
      const artifactVersions = [createArtifactVersion()];

      render(
        <MessagePreview
          content="   "
          artifactVersions={artifactVersions}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      expect(screen.queryByTestId('markdown-content')).not.toBeInTheDocument();
    });
  });

  describe('artifact title update event listener', () => {
    it('should update title when artifact-title-updated event is fired', async () => {
      const artifactVersions = [
        createArtifactVersion({
          title: 'Original Title',
          artifact: {
            id: 123,
            title: 'Original Title',
            content: 'content',
            file_extension: 'md',
            version_count: 1,
            current_version_number: 1,
            date_created: new Date().toISOString(),
            date_updated: new Date().toISOString(),
          },
        }),
      ];

      render(
        <MessagePreview
          content="Content"
          artifactVersions={artifactVersions}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      expect(screen.getByTestId('canvas-title')).toHaveTextContent(
        'Original Title',
      );

      // Dispatch title update event
      const event = new CustomEvent('artifact-title-updated', {
        detail: { artifactId: 123, title: 'Updated Title' },
      });
      window.dispatchEvent(event);

      await waitFor(() => {
        expect(screen.getByTestId('canvas-title')).toHaveTextContent(
          'Updated Title',
        );
      });
    });

    it('should not update title when event artifactId does not match', async () => {
      const artifactVersions = [
        createArtifactVersion({
          is_current: true,
          title: 'Original Title',
          artifact: {
            id: 123,
            title: 'Original Title',
            content: 'content',
            file_extension: 'md',
            version_count: 1,
            current_version_number: 1,
            date_created: new Date().toISOString(),
            date_updated: new Date().toISOString(),
          },
        }),
      ];

      render(
        <MessagePreview
          content="Content"
          artifactVersions={artifactVersions}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      const event = new CustomEvent('artifact-title-updated', {
        detail: { artifactId: 456, title: 'Different Title' },
      });
      window.dispatchEvent(event);

      // Title should remain unchanged
      expect(screen.getByText('Original Title')).toBeInTheDocument();
    });
  });

  describe('snippet generation', () => {
    it('should build correct snippet from content', () => {
      const artifactVersions = [
        createArtifactVersion({
          content: '# Header\n\n**Bold** content with *italic* text',
        }),
      ];

      render(
        <MessagePreview
          content="Content"
          artifactVersions={artifactVersions}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      // The component should render without crashing
      expect(screen.getByTestId('canvas-message-preview')).toBeInTheDocument();
    });

    it('should truncate long content to 150 characters', () => {
      const longContent = 'A'.repeat(200);
      const artifactVersions = [
        createArtifactVersion({
          content: longContent,
        }),
      ];

      render(
        <MessagePreview
          content="Content"
          artifactVersions={artifactVersions}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      // Component should handle truncation
      expect(screen.getByTestId('canvas-message-preview')).toBeInTheDocument();
    });
  });

  describe('non-current version rendering', () => {
    it('should render simplified button for non-current versions', () => {
      const artifactVersions = [
        createArtifactVersion({
          is_current: false,
          version_number: 1,
          title: 'Old Document',
        }),
      ];

      render(
        <MessagePreview
          content="Content"
          artifactVersions={artifactVersions}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      // Non-current version shows title and version number separately
      expect(screen.getByText('Old Document')).toBeInTheDocument();
      expect(screen.getByText('Version 1')).toBeInTheDocument();
    });

    it('should display version number for non-current versions', () => {
      const artifactVersions = [
        createArtifactVersion({
          is_current: false,
          version_number: 3,
          title: 'Some Document',
        }),
      ];

      render(
        <MessagePreview
          content="Content"
          artifactVersions={artifactVersions}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      expect(screen.getByText('Some Document')).toBeInTheDocument();
      expect(screen.getByText('Version 3')).toBeInTheDocument();
    });
  });

  describe('binary artifacts', () => {
    const createBinaryVersion = (
      artifactOverrides: Record<string, unknown> = {},
    ): ArtifactVersion =>
      createArtifactVersion({
        content: '',
        title: 'report.pdf',
        artifact: {
          id: 42,
          title: 'report.pdf',
          content: '',
          file_extension: 'pdf',
          username: 'artifact-owner',
          version_count: 1,
          current_version_number: 1,
          date_created: new Date().toISOString(),
          date_updated: new Date().toISOString(),
          // Runtime-only API fields (predate the SDK type)
          ...({ is_binary: true, mime_type: 'application/pdf' } as object),
          ...artifactOverrides,
        } as ArtifactVersion['artifact'],
      });

    it('marks a pdf artifact binary', () => {
      render(
        <MessagePreview
          content=""
          artifactVersions={[createBinaryVersion()]}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      expect(screen.getByTestId('canvas-is-binary')).toHaveTextContent('true');
    });

    it('builds a binary open payload with toolType binary, mime type and no content', () => {
      render(
        <MessagePreview
          content=""
          artifactVersions={[createBinaryVersion()]}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      fireEvent.click(screen.getByTestId('canvas-open-btn'));

      expect(mockOnOpenCanvas).toHaveBeenCalledWith(
        expect.objectContaining({
          toolType: 'binary',
          isBinary: true,
          mimeType: 'application/pdf',
          fileExtension: 'pdf',
          content: '',
          artifactId: 42,
        }),
      );
    });

    it('marks non-displayable binaries (zip) as binary too — the canvas shows its no-preview message', () => {
      render(
        <MessagePreview
          content=""
          artifactVersions={[
            createBinaryVersion({
              title: 'archive.zip',
              file_extension: 'zip',
              mime_type: 'application/zip',
            }),
          ]}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      expect(screen.getByTestId('canvas-is-binary')).toHaveTextContent('true');
    });

    it('builds an open payload with toolType binary for zip artifacts', () => {
      render(
        <MessagePreview
          content=""
          artifactVersions={[
            createBinaryVersion({
              title: 'archive.zip',
              file_extension: 'zip',
              mime_type: 'application/zip',
            }),
          ]}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      fireEvent.click(screen.getByTestId('canvas-open-btn'));

      expect(mockOnOpenCanvas).toHaveBeenCalledWith(
        expect.objectContaining({
          toolType: 'binary',
          isBinary: true,
          mimeType: 'application/zip',
          fileExtension: 'zip',
        }),
      );
    });

    it('prioritizes the binary file when the stream left a txt placeholder extension but the title is a filename', () => {
      // During live streaming the synthesized version can carry
      // file_extension "txt" while the artifact is really "report.pdf" —
      // binary content must win over the streamed text rendering.
      render(
        <MessagePreview
          content=""
          artifactVersions={[
            createBinaryVersion({
              title: 'report.pdf',
              file_extension: 'txt',
              is_binary: undefined,
              mime_type: undefined,
            }),
          ]}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      expect(screen.getByTestId('canvas-is-binary')).toHaveTextContent('true');

      fireEvent.click(screen.getByTestId('canvas-open-btn'));
      expect(mockOnOpenCanvas).toHaveBeenCalledWith(
        expect.objectContaining({
          toolType: 'binary',
          isBinary: true,
          fileExtension: 'pdf',
          mimeType: 'application/pdf',
        }),
      );
    });

    it('falls back to the file extension when is_binary/mime_type are absent (live streaming)', () => {
      render(
        <MessagePreview
          content=""
          artifactVersions={[
            createBinaryVersion({
              title: 'data.xlsx',
              file_extension: 'xlsx',
              is_binary: undefined,
              mime_type: undefined,
            }),
          ]}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      expect(screen.getByTestId('canvas-is-binary')).toHaveTextContent('true');
    });

    it('treats regular markdown artifacts as non-binary', () => {
      render(
        <MessagePreview
          content=""
          artifactVersions={[createArtifactVersion()]}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      expect(screen.getByTestId('canvas-is-binary')).toHaveTextContent('false');
    });

    describe('html artifacts', () => {
      const PAGE =
        '<!doctype html><html><body><h1>Calculator</h1></body></html>';

      // An html artifact is text on the wire: the flag off, no link, its text
      // in `content`. Titled by a file name it is a file; in words, a document.
      const createHtmlVersion = (
        title: string,
        text: string = PAGE,
        fileExtension: string = 'html',
      ): ArtifactVersion => ({
        ...createBinaryVersion({
          title,
          content: text,
          file_extension: fileExtension,
          is_binary: false,
          mime_type: '',
        }),
        title,
        content: text,
      });

      it('shows an html file as a file card and opens it in the file viewer', () => {
        render(
          <MessagePreview
            content=""
            artifactVersions={[createHtmlVersion('calculator.html')]}
            onOpenCanvas={mockOnOpenCanvas}
          />,
        );

        expect(screen.getByTestId('canvas-is-binary')).toHaveTextContent(
          'true',
        );

        fireEvent.click(screen.getByTestId('canvas-open-btn'));

        expect(mockOnOpenCanvas).toHaveBeenCalledWith(
          expect.objectContaining({
            toolType: 'binary',
            isBinary: true,
            fileExtension: 'html',
            mimeType: 'text/html',
            content: PAGE,
          }),
        );
        expect(screen.queryByTestId('canvas-file-label')).toBeNull();
        expect(screen.getByTestId('canvas-content')).toBeEmptyDOMElement();
      });

      // A file that came with a link is read from the link, not from text.
      it.each([
        [
          'on the artifact',
          { binary_url: 'https://files.test/c.html?s=1' },
          {},
        ],
        ['on the version', {}, { binary_url: 'https://files.test/c.html?s=1' }],
      ])(
        'opens an html file without its text when it has a link %s',
        (_where, artifactLink, versionLink) => {
          const version = createHtmlVersion('calculator.html');

          render(
            <MessagePreview
              content=""
              artifactVersions={[
                {
                  ...version,
                  ...versionLink,
                  artifact: { ...version.artifact, ...artifactLink },
                },
              ]}
              onOpenCanvas={mockOnOpenCanvas}
            />,
          );

          fireEvent.click(screen.getByTestId('canvas-open-btn'));

          expect(mockOnOpenCanvas).toHaveBeenCalledWith(
            expect.objectContaining({ toolType: 'binary', content: '' }),
          );
        },
      );

      it('opens html written under a title in words as a document, with its text', () => {
        render(
          <MessagePreview
            content=""
            artifactVersions={[createHtmlVersion('Landing Page')]}
            onOpenCanvas={mockOnOpenCanvas}
          />,
        );

        expect(screen.getByTestId('canvas-is-binary')).toHaveTextContent(
          'false',
        );

        expect(screen.queryByTestId('canvas-file-label')).toBeNull();

        fireEvent.click(screen.getByTestId('canvas-open-btn'));

        expect(mockOnOpenCanvas).toHaveBeenCalledWith(
          expect.objectContaining({
            toolType: 'canvas',
            isBinary: false,
            fileExtension: 'html',
            content: PAGE,
          }),
        );
      });

      // An html file edited in the editor is saved as markdown, and markdown
      // is no page to run.
      it('opens an html file whose text is markdown as a document', () => {
        const markdown = '# Calculator\n\nAdds two numbers.';

        render(
          <MessagePreview
            content=""
            artifactVersions={[createHtmlVersion('calculator.html', markdown)]}
            onOpenCanvas={mockOnOpenCanvas}
          />,
        );

        expect(screen.getByTestId('canvas-is-binary')).toHaveTextContent(
          'false',
        );

        fireEvent.click(screen.getByTestId('canvas-open-btn'));

        expect(mockOnOpenCanvas).toHaveBeenCalledWith(
          expect.objectContaining({
            toolType: 'canvas',
            isBinary: false,
            content: markdown,
          }),
        );
      });

      // A partial update holds only the piece that changed, from a selection
      // in the editor, so the file is being edited there. The piece is markup,
      // so its text alone would not keep the file out of the file viewer.
      it.each([
        ['calculator.html', 'html'],
        ['calculator.htm', 'htm'],
      ])(
        'shows %s with a partial update as a document card',
        (title, fileExtension) => {
          render(
            <MessagePreview
              content=""
              artifactVersions={[
                {
                  ...createHtmlVersion(
                    title,
                    '<button id="equals">=</button>',
                    fileExtension,
                  ),
                  is_partial: true,
                },
              ]}
              onOpenCanvas={mockOnOpenCanvas}
            />,
          );

          expect(screen.getByTestId('canvas-is-binary')).toHaveTextContent(
            'false',
          );

          fireEvent.click(screen.getByTestId('canvas-open-btn'));

          expect(mockOnOpenCanvas).toHaveBeenCalledWith(
            expect.objectContaining({ isBinary: false, fileExtension }),
          );
        },
      );
    });

    // A reply can share a file and write a document in the canvas. It still
    // has one card, and the card is the file's whichever arrived first.
    describe('a reply that shares a file and writes a document', () => {
      const notes = createArtifactVersion({ id: 2, title: 'Notes' });

      it.each([
        ['the file arrived first', [createBinaryVersion(), notes]],
        ['the document arrived first', [notes, createBinaryVersion()]],
      ])('shows one card, for the file, when %s', (_order, versions) => {
        render(
          <MessagePreview
            content=""
            artifactVersions={versions}
            onOpenCanvas={mockOnOpenCanvas}
          />,
        );

        expect(screen.getAllByTestId('canvas-message-preview')).toHaveLength(1);
        expect(screen.getByTestId('canvas-title')).toHaveTextContent(
          'report.pdf',
        );

        fireEvent.click(screen.getByTestId('canvas-open-btn'));

        expect(mockOnOpenCanvas).toHaveBeenCalledWith(
          expect.objectContaining({ toolType: 'binary', artifactId: 42 }),
        );
      });

      it('keeps the card on the first document when the reply has no file', () => {
        const plan = createArtifactVersion({
          id: 3,
          title: 'Plan',
          artifact: {
            ...notes.artifact,
            id: 300,
            title: 'Plan',
          },
        });

        render(<MessagePreview content="" artifactVersions={[notes, plan]} />);

        expect(screen.getAllByTestId('canvas-message-preview')).toHaveLength(1);
        expect(screen.getByTestId('canvas-title')).toHaveTextContent('Notes');
      });

      // A code file is text for the file view, not a file the viewer shows,
      // so it never takes the card from one.
      it.each([
        ['the code file arrived first', true],
        ['the shared file arrived first', false],
      ])(
        'keeps the card on the shared file when %s',
        (_order, codeFileFirst) => {
          const codeFile = createTextVersion('chart.py', 'py', 'print(1)');
          const sharedFile = createBinaryVersion();

          render(
            <MessagePreview
              content=""
              artifactVersions={
                codeFileFirst ? [codeFile, sharedFile] : [sharedFile, codeFile]
              }
              onOpenCanvas={mockOnOpenCanvas}
            />,
          );

          expect(screen.getAllByTestId('canvas-message-preview')).toHaveLength(
            1,
          );
          expect(screen.getByTestId('canvas-title')).toHaveTextContent(
            'report.pdf',
          );
          expect(screen.queryByTestId('canvas-file-label')).toBeNull();
        },
      );

      it('shows one card, for whichever came first, when the reply wrote a code file and a document', () => {
        const codeFile = createTextVersion('chart.py', 'py', 'print(1)');

        const { unmount } = render(
          <MessagePreview content="" artifactVersions={[codeFile, notes]} />,
        );

        expect(screen.getAllByTestId('canvas-message-preview')).toHaveLength(1);
        expect(screen.getByTestId('canvas-title')).toHaveTextContent(
          'chart.py',
        );
        unmount();

        render(
          <MessagePreview content="" artifactVersions={[notes, codeFile]} />,
        );

        expect(screen.getAllByTestId('canvas-message-preview')).toHaveLength(1);
        expect(screen.getByTestId('canvas-title')).toHaveTextContent('Notes');
      });

      // Only the latest file is kept, so an earlier version of one must not
      // take the card from something that can be opened.
      it('leaves the card with the document when the file here is an earlier version', () => {
        const earlierFile = { ...createBinaryVersion(), is_current: false };

        render(
          <MessagePreview content="" artifactVersions={[earlierFile, notes]} />,
        );

        expect(screen.getByTestId('canvas-title')).toHaveTextContent('Notes');
        expect(screen.queryByText('Version 1')).toBeNull();
      });
    });
  });

  describe('text artifacts', () => {
    const SCRIPT = 'import math\n\nprint(math.pi)\n';

    // Code, configuration and data open in the read-only file view. The
    // extension is the artifact's own: a file written during a live reply
    // can carry the "txt" stand-in, and then its title is the file's name.
    it.each([
      ['chart.py', 'py', 'Python file'],
      ['settings.json', 'json', 'JSON file'],
      ['script.py', 'txt', 'Python file'],
      ['Dockerfile', 'txt', 'Dockerfile'],
    ])(
      'opens %s (extension "%s") in the file view, named "%s"',
      (title, fileExtension, label) => {
        render(
          <MessagePreview
            content=""
            artifactVersions={[createTextVersion(title, fileExtension, SCRIPT)]}
            onOpenCanvas={mockOnOpenCanvas}
          />,
        );

        expect(screen.getByTestId('canvas-title')).toHaveTextContent(title);
        expect(screen.getByTestId('canvas-file-label')).toHaveTextContent(
          label,
        );
        expect(screen.getByTestId('canvas-file-label').textContent).toBe(label);
        expect(screen.getByTestId('canvas-is-binary')).toHaveTextContent(
          'false',
        );
        // No snippet: it would read the file's text as markdown.
        expect(screen.getByTestId('canvas-content')).toBeEmptyDOMElement();
        expect(screen.getByTestId('canvas-preview-text')).toBeEmptyDOMElement();

        fireEvent.click(screen.getByTestId('canvas-open-btn'));

        expect(mockOnOpenCanvas).toHaveBeenCalledTimes(1);
        const payload = mockOnOpenCanvas.mock.calls[0][0] as CanvasOpenPayload;
        expect(payload).toMatchObject({
          toolType: 'code',
          isBinary: false,
          fileExtension,
          content: SCRIPT,
          artifactId: 700,
        });
        expect(payload.mimeType).toBeUndefined();
      },
    );

    // An older backend sends a type and no flag, and a type such as
    // "application/x-python" does not start with "text/".
    it('keeps a code file out of the file viewer when only its type is known', () => {
      const version = createTextVersion('chart.py', 'py', SCRIPT);

      render(
        <MessagePreview
          content=""
          artifactVersions={[
            {
              ...version,
              artifact: {
                ...version.artifact,
                ...({
                  is_binary: undefined,
                  mime_type: 'application/x-python',
                } as object),
              },
            },
          ]}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      expect(screen.getByTestId('canvas-is-binary')).toHaveTextContent('false');

      fireEvent.click(screen.getByTestId('canvas-open-btn'));

      expect(mockOnOpenCanvas).toHaveBeenCalledWith(
        expect.objectContaining({
          toolType: 'code',
          isBinary: false,
          content: SCRIPT,
        }),
      );
    });

    // "md" stands in for a missing extension on a document; a file keeps none.
    it('opens a code file that has no extension of its own under no extension', () => {
      const version = createTextVersion('script.py', 'txt', SCRIPT);

      render(
        <MessagePreview
          content=""
          artifactVersions={[
            {
              ...version,
              artifact: {
                ...version.artifact,
                file_extension: undefined as unknown as string,
              },
            },
          ]}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      expect(screen.getByTestId('canvas-file-label')).toHaveTextContent(
        'Python file',
      );

      fireEvent.click(screen.getByTestId('canvas-open-btn'));

      expect(mockOnOpenCanvas).toHaveBeenCalledWith(
        expect.objectContaining({ toolType: 'code', fileExtension: '' }),
      );
    });

    it('opens a code file written during a live reply, which has no flags yet', () => {
      const version = createTextVersion('script.py', 'txt', SCRIPT);

      render(
        <MessagePreview
          content=""
          artifactVersions={[
            {
              ...version,
              artifact: {
                ...version.artifact,
                ...({ is_binary: undefined, mime_type: undefined } as object),
              },
            },
          ]}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      expect(screen.getByTestId('canvas-file-label')).toHaveTextContent(
        'Python file',
      );

      fireEvent.click(screen.getByTestId('canvas-open-btn'));

      expect(mockOnOpenCanvas).toHaveBeenCalledWith(
        expect.objectContaining({ toolType: 'code', isBinary: false }),
      );
    });

    it.each([
      ['Quarterly Plan', 'md', 'md'],
      ['Meeting Notes', 'txt', 'txt'],
      ['notes.txt', 'txt', 'txt'],
      ['sales.csv', 'csv', 'csv'],
    ])(
      'opens %s (extension "%s") as a document',
      (title, fileExtension, openedAs) => {
        const text = 'Region,Total\nNorth,12';

        render(
          <MessagePreview
            content=""
            artifactVersions={[createTextVersion(title, fileExtension, text)]}
            onOpenCanvas={mockOnOpenCanvas}
          />,
        );

        expect(screen.queryByTestId('canvas-file-label')).toBeNull();
        expect(screen.getByTestId('canvas-is-binary')).toHaveTextContent(
          'false',
        );
        expect(screen.getByTestId('canvas-content').textContent).toBe(text);

        fireEvent.click(screen.getByTestId('canvas-open-btn'));

        expect(mockOnOpenCanvas).toHaveBeenCalledWith(
          expect.objectContaining({
            toolType: 'canvas',
            isBinary: false,
            fileExtension: openedAs,
            content: text,
          }),
        );
      },
    );

    it('still opens an svg in the file viewer, drawn from its text', () => {
      const svg =
        '<svg xmlns="http://www.w3.org/2000/svg"><circle r="4"/></svg>';

      render(
        <MessagePreview
          content=""
          artifactVersions={[createTextVersion('logo.svg', 'svg', svg)]}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      expect(screen.getByTestId('canvas-is-binary')).toHaveTextContent('true');
      expect(screen.queryByTestId('canvas-file-label')).toBeNull();

      fireEvent.click(screen.getByTestId('canvas-open-btn'));

      expect(mockOnOpenCanvas).toHaveBeenCalledWith(
        expect.objectContaining({
          toolType: 'binary',
          isBinary: true,
          fileExtension: 'svg',
          mimeType: 'image/svg+xml',
          content: svg,
        }),
      );
    });

    // A partial update holds only the piece that changed, which is not the
    // file: a file view reads the file itself.
    it.each([
      ['chart.py', 'py', 'code'],
      ['logo.svg', 'svg', 'binary'],
    ])(
      'opens %s without text when its version is a partial update',
      (title, fileExtension, toolType) => {
        render(
          <MessagePreview
            content=""
            artifactVersions={[
              createTextVersion(title, fileExtension, 'the changed piece', {
                is_partial: true,
              }),
            ]}
            onOpenCanvas={mockOnOpenCanvas}
          />,
        );

        fireEvent.click(screen.getByTestId('canvas-open-btn'));

        expect(mockOnOpenCanvas).toHaveBeenCalledWith(
          expect.objectContaining({ toolType, content: '' }),
        );
      },
    );

    it('opens an earlier version of a code file in the file view too', () => {
      render(
        <MessagePreview
          content=""
          artifactVersions={[
            createTextVersion('chart.py', 'py', SCRIPT, {
              is_current: false,
              version_number: 2,
            }),
          ]}
          onOpenCanvas={mockOnOpenCanvas}
        />,
      );

      expect(screen.queryByTestId('canvas-message-preview')).toBeNull();
      fireEvent.click(screen.getByRole('button', { name: /chart\.py/ }));

      expect(mockOnOpenCanvas).toHaveBeenCalledWith(
        expect.objectContaining({
          toolType: 'code',
          fileExtension: 'py',
          content: SCRIPT,
          metadata: expect.objectContaining({ versionNumber: 2 }),
        }),
      );
    });
  });
});
