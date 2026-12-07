export interface PickedImage {
  uri: string;
  width: number;
  height: number;
}

/**
 * Compress before saving using an offscreen HTML5 canvas:
 * max width 512 for logos, 800–1200 for photos, 70% JPEG data URL.
 */
export async function compressImage(uri: string, maxWidth: number): Promise<PickedImage> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({ uri, width: img.width, height: img.height });
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const compressed = canvas.toDataURL('image/jpeg', 0.7);
      resolve({ uri: compressed, width, height });
    };
    img.onerror = () => reject(new Error('unknown'));
    img.src = uri;
  });
}

function selectFile(capture?: boolean): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    if (capture) {
      input.setAttribute('capture', 'environment');
    }
    input.onchange = () => {
      const file = input.files?.[0] ?? null;
      resolve(file);
    };
    input.oncancel = () => resolve(null);
    input.click();
  });
}

function readAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('unknown'));
    };
    reader.onerror = () => reject(new Error('unknown'));
    reader.readAsDataURL(file);
  });
}

export async function pickImage(options?: {
  maxWidth?: number;
  aspect?: [number, number];
  allowsEditing?: boolean;
}): Promise<PickedImage | null> {
  const file = await selectFile(false);
  if (!file) return null;
  const dataUrl = await readAsDataURL(file);
  return compressImage(dataUrl, options?.maxWidth ?? 512);
}

export async function takePhoto(options?: { maxWidth?: number }): Promise<PickedImage | null> {
  const file = await selectFile(true);
  if (!file) return null;
  const dataUrl = await readAsDataURL(file);
  return compressImage(dataUrl, options?.maxWidth ?? 800);
}

export const imageErrorCopy = {
  permission_denied: 'DIOKS needs access to your photos to add an image. Please allow access in your browser.',
  unknown: 'That image could not be added. Please try another one.',
} as const;
