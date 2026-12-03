import React, { useEffect, useMemo, useState } from 'react';
import { FileText } from 'lucide-react';
import Markdown from '@/components/markdown';
import { CanvasMessagePreview } from './canvas-message-preview';
import type { CanvasOpenPayload } from './types';
import type { ArtifactVersion } from '@iblai/iblai-js/web-utils';
import {
  describeTextFile,
  isCodeFile,
  resolveBinaryMimeType,
  resolveEffectiveFileExtension,
  shouldUseBinaryCanvas,
} from '@iblai/iblai-js/web-containers';

// Get the current/latest artifact version from the versions array
const getCurrentArtifactVersion = (
  artifactVersions?: ArtifactVersion[],
): ArtifactVersion | null => {
  if (!artifactVersions || artifactVersions.length === 0) {
    return null;
  }

  // First try to find the current version
  const currentVersion = artifactVersions.find((v) => v.is_current);
  if (currentVersion) {
    return currentVersion;
  }

  // Fallback to the latest version (highest version number)
  return artifactVersions.reduce((latest, current) => {
    if (!latest || current.version_number > latest.version_number) {
      return current;
    }
    return latest;
  }, artifactVersions[0]);
};

// Build snippet preview from content
const buildSnippet = (content: string, maxLength: number = 150): string => {
  if (!content) return '';

  // Remove markdown syntax for preview
  const plainText = content
    .replace(/#{1,6}\s/g, '') // Remove headers
    .replace(/\*\*([^*]+)\*\*/g, '$1') // Remove bold
    .replace(/\*([^*]+)\*/g, '$1') // Remove italic
    .replace(/`([^`]+)`/g, '$1') // Remove inline code
    .replace(/```[\s\S]*?```/g, '') // Remove code blocks
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // Remove links
    .replace(/\n+/g, ' ') // Replace newlines with spaces
    .replace(/\s+/g, ' ') // Normalize whitespace
    .trim();

  if (plainText.length <= maxLength) {
    return plainText;
  }

  return `${plainText.slice(0, maxLength)}…`;
};

// `is_binary` / `mime_type` are returned by the API but predate the SDK's
// ArtifactData type; live-streamed artifacts lack them entirely, so the
// extension map inside isBinaryArtifact is the fallback.
const readBinaryFields = (version: ArtifactVersion) =>
  (version.artifact ?? {}) as {
    is_binary?: boolean;
    mime_type?: string | null;
    binary_url?: string | null;
  };

// Versions synthesized during live streaming can carry a "txt"/missing
// placeholder extension while the artifact is really a file titled by
// filename ("report.pdf") — resolve against the title so binary content
// gets priority over any streamed text rendering.
const resolveVersionFileExtension = (version: ArtifactVersion): string =>
  resolveEffectiveFileExtension(
    version.artifact?.file_extension,
    version.artifact?.title || version.title,
  ) ??
  version.artifact?.file_extension ??
  'md';

// Code, configuration and data: text that is a file, shown as it is and never
// as a document. Told from the artifact's own extension, since the 'md'
// stand-in above would make a file named "script.py" a document.
const isTextFileForTheFileView = (version: ArtifactVersion): boolean =>
  isCodeFile({
    isBinary: readBinaryFields(version).is_binary,
    mimeType: readBinaryFields(version).mime_type,
    fileExtension: version.artifact?.file_extension,
    title: version.artifact?.title || version.title,
  });

// A partial update's text is only the piece that changed, so it never stands
// for the file, and an html file that has one is being edited in the editor.
const opensInFileViewer = (version: ArtifactVersion): boolean => {
  if (isTextFileForTheFileView(version)) return false;
  const fileExtension = resolveVersionFileExtension(version);
  if (version.is_partial && /^html?$/.test(fileExtension)) return false;
  return shouldUseBinaryCanvas({
    isBinary: readBinaryFields(version).is_binary,
    mimeType: readBinaryFields(version).mime_type,
    fileExtension,
    title: version.artifact?.title || version.title,
    content: version.is_partial
      ? undefined
      : version.content || version.artifact?.content,
  });
};

// An svg or an html page that is text on the wire has no link: the file view
// shows it from the text its version holds, as the SDK's isTextViewerFile says.
const isTextOnTheWire = (
  version: ArtifactVersion,
  fileExtension: string,
): boolean =>
  /^(svg|html?)$/.test(fileExtension) &&
  readBinaryFields(version).is_binary !== true &&
  !(
    (version as { binary_url?: string | null }).binary_url ??
    readBinaryFields(version).binary_url
  );

// A reply has one card. When it shared a file and also wrote a document in
// the canvas, the card is the file's, as in the SDK's chat: the first
// artifact in the list could be either of the two.
const getReplyArtifactVersion = (
  artifactVersions?: ArtifactVersion[],
): ArtifactVersion | null =>
  artifactVersions?.find(
    (version) => version.is_current && opensInFileViewer(version),
  ) ?? getCurrentArtifactVersion(artifactVersions);

interface MessagePreviewProps {
  content: string;
  artifactVersions?: ArtifactVersion[];
  streamingArtifactId?: number;
  onOpenCanvas?: (payload: CanvasOpenPayload) => void;
}

export function MessagePreview({
  content,
  artifactVersions,
  onOpenCanvas,
  streamingArtifactId,
}: MessagePreviewProps) {
  const currentArtifact = useMemo(
    () => getReplyArtifactVersion(artifactVersions),
    [artifactVersions],
  );
  const fallbackVersion =
    artifactVersions && artifactVersions.length > 0
      ? artifactVersions[0]
      : null;

  const selectedVersion = currentArtifact ?? fallbackVersion;

  const [displayTitle, setDisplayTitle] = useState<string | null>(null);
  const artifactId = selectedVersion?.artifact?.id;

  useEffect(() => {
    const nextTitle =
      selectedVersion?.title ||
      selectedVersion?.artifact?.title ||
      'Untitled Artifact';
    setDisplayTitle(nextTitle);
  }, [selectedVersion?.title, selectedVersion?.artifact?.title]);

  useEffect(() => {
    const handler = (
      event: CustomEvent<{ artifactId: number; title: string }>,
    ) => {
      if (!artifactId) return;
      if (Number(event.detail?.artifactId) === artifactId) {
        setDisplayTitle(event.detail.title);
      }
    };
    window.addEventListener('artifact-title-updated' as any, handler as any);
    return () => {
      window.removeEventListener(
        'artifact-title-updated' as any,
        handler as any,
      );
    };
  }, [artifactId]);

  if (!selectedVersion) {
    return <Markdown>{content}</Markdown>;
  }

  const artifact = selectedVersion.artifact;
  const artifactContent = selectedVersion.content || artifact.content || '';
  const isCode = isTextFileForTheFileView(selectedVersion);
  const fileExtension = isCode
    ? (artifact.file_extension ?? '')
    : resolveVersionFileExtension(selectedVersion);
  const { mime_type: rawMimeType } = readBinaryFields(selectedVersion);
  const isBinary = opensInFileViewer(selectedVersion);
  const mimeType = isBinary
    ? resolveBinaryMimeType(fileExtension, rawMimeType)
    : undefined;
  const toolType = isBinary ? 'binary' : isCode ? 'code' : 'canvas';
  const fileKind = isCode
    ? describeTextFile({
        fileExtension,
        title: artifact.title || selectedVersion.title,
      })
    : null;
  const fileLabel = fileKind
    ? fileKind.wholeName
      ? fileKind.label
      : `${fileKind.label} file`
    : undefined;

  const payload: CanvasOpenPayload = {
    title: displayTitle || 'Untitled Artifact',
    // A partial update's text is only the piece that changed, so a file view
    // reads the file itself.
    content:
      (isBinary && !isTextOnTheWire(selectedVersion, fileExtension)) ||
      ((isBinary || isCode) && selectedVersion.is_partial)
        ? ''
        : artifactContent,
    toolType,
    artifactId: artifact.id,
    org: undefined, // Will be resolved from context
    userId: artifact.username,
    fileExtension,
    isBinary,
    mimeType,
    metadata: {
      sessionId: artifact.session_id || selectedVersion.session_id,
      versionNumber: selectedVersion.version_number,
      versionCount: artifact.version_count,
      currentVersionNumber: artifact.current_version_number,
      ...artifact.metadata,
    },
  };

  const previewText = isBinary || isCode ? '' : buildSnippet(artifactContent);

  const renderArtifactPreview = () => {
    if (selectedVersion.is_current) {
      const isStreaming =
        streamingArtifactId !== undefined && artifactId === streamingArtifactId;
      return (
        <CanvasMessagePreview
          title={displayTitle || 'Untitled Artifact'}
          content={isBinary || isCode ? '' : artifactContent}
          previewText={previewText}
          fileLabel={fileLabel}
          payload={payload}
          onOpenCanvas={onOpenCanvas}
          isStreaming={isStreaming}
          isBinary={isBinary}
        />
      );
    }

    return (
      <button
        className="flex w-full cursor-pointer items-start gap-3 rounded-lg border border-gray-200 bg-white px-3 py-2 text-left hover:border-gray-300"
        onClick={() => onOpenCanvas?.(payload)}
      >
        <div className="mt-1">
          <FileText className="h-5 w-5 text-gray-500" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium text-gray-900">
            {displayTitle || 'Untitled Artifact'}
          </div>
          <div className="text-xs text-gray-600">
            Version {selectedVersion.version_number}
          </div>
        </div>
      </button>
    );
  };

  return (
    <div className="space-y-3">
      {content && content.trim() && (
        <div className="text-gray-800">
          <Markdown>{content}</Markdown>
        </div>
      )}
      {renderArtifactPreview()}
    </div>
  );
}
