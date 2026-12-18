// Safe resume viewer & download utility
// Fixes modern browser (Chrome/Edge/Safari) blocking top-level navigation to data: URLs (blank white screen)

export const getResumeBlobUrl = (url: string | null | undefined): string | null => {
  if (!url) return null;
  const trimmed = url.trim();

  // If already a blob URL or standard http/https link, return as-is
  if (trimmed.startsWith('blob:') || trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }

  // Handle data: URL or raw base64 (e.g. JVBERi0... which is base64 for %PDF-)
  if (trimmed.startsWith('data:') || trimmed.startsWith('JVBERi0') || trimmed.length > 300) {
    try {
      let mime = 'application/pdf';
      let base64Data = trimmed;

      if (trimmed.startsWith('data:')) {
        const parts = trimmed.split(',');
        const mimeMatch = parts[0].match(/:(.*?);/);
        if (mimeMatch) mime = mimeMatch[1];
        base64Data = parts[1] || '';
      }

      // Clean base64: remove whitespace, newlines, carriage returns
      base64Data = base64Data.replace(/[\s\r\n]+/g, '');

      // Decode base64
      const binaryString = atob(base64Data);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      const blob = new Blob([bytes], { type: mime });
      return URL.createObjectURL(blob);
    } catch (err) {
      console.error('Error generating resume blob URL:', err);
      return null;
    }
  }

  return trimmed;
};

export const openResumeSafe = (url: string | null | undefined, e?: React.MouseEvent) => {
  if (e) {
    e.preventDefault();
    e.stopPropagation();
  }
  if (!url) return;

  const trimmed = url.trim();

  // If it's a data URL or base64, convert to Blob URL first
  if (trimmed.startsWith('data:') || trimmed.startsWith('JVBERi0') || trimmed.length > 300) {
    try {
      const blobUrl = getResumeBlobUrl(trimmed);
      if (blobUrl) {
        // Open the Blob URL via an anchor with target="_blank"
        const link = document.createElement('a');
        link.href = blobUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // Keep blob URL alive for 2 minutes so browser PDF viewer initializes completely
        setTimeout(() => URL.revokeObjectURL(blobUrl), 120000);
        return;
      }
    } catch (err) {
      console.error('Error opening base64 resume:', err);
    }

    // Fallback: trigger safe download if opening fails
    downloadResumeSafe(trimmed, 'Candidate_Resume.pdf');
    return;
  }

  // Standard HTTP/HTTPS or relative URL
  const link = document.createElement('a');
  link.href = trimmed;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const downloadResumeSafe = (
  url: string | null | undefined,
  filename: string = 'Candidate_Resume.pdf',
  e?: React.MouseEvent
) => {
  if (e) {
    e.preventDefault();
    e.stopPropagation();
  }
  if (!url) return;

  const trimmed = url.trim();
  let cleanName = filename.trim();
  if (!cleanName.toLowerCase().endsWith('.pdf') && !cleanName.toLowerCase().endsWith('.docx')) {
    cleanName += '.pdf';
  }

  if (trimmed.startsWith('data:') || trimmed.startsWith('JVBERi0') || trimmed.length > 300) {
    try {
      const blobUrl = getResumeBlobUrl(trimmed);
      if (blobUrl) {
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = cleanName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        setTimeout(() => URL.revokeObjectURL(blobUrl), 120000);
        return;
      }
    } catch (err) {
      console.error('Error downloading base64 resume:', err);
    }
  }

  // Fallback for standard URL
  const link = document.createElement('a');
  link.href = trimmed;
  link.download = cleanName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
