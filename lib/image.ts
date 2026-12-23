import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

/**
 * A picked image, ready to append to a FormData.
 *
 * The server's multer config accepts jpeg, jpg, png, gif and webp up to 5 MB,
 * and checks BOTH the mimetype and the file extension — so `name` must carry a
 * real extension or the upload is rejected as "Only image files are allowed".
 */
export type PickedImage = {
  uri: string;
  name: string;
  type: string;
  /** Bytes, when the platform reports it. */
  size?: number;
};

const MAX_BYTES = 5 * 1024 * 1024;

const EXT_FOR_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
};

export class ImageTooLargeError extends Error {
  constructor(size: number) {
    super(`That image is ${(size / 1024 / 1024).toFixed(1)} MB. The limit is 5 MB.`);
    this.name = 'ImageTooLargeError';
  }
}

export class UnsupportedImageError extends Error {
  constructor() {
    super('That file type is not supported. Pick a JPEG, PNG, GIF or WebP.');
    this.name = 'UnsupportedImageError';
  }
}

/**
 * Opens the photo library and returns a validated image, or null if the user
 * cancelled. Throws if the picked file would be rejected by the server.
 */
export async function pickRecipeImage(): Promise<PickedImage | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Photo access is off. Turn it on in Settings to add a picture.');
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    // Re-encodes to JPEG on iOS, which keeps HEIC photos off a server that
    // does not accept them, and keeps most pictures under the 5 MB limit.
    quality: 0.7,
    exif: false,
  });

  if (result.canceled || result.assets.length === 0) return null;

  const asset = result.assets[0];
  const mime = (asset.mimeType ?? 'image/jpeg').toLowerCase();
  const ext = EXT_FOR_MIME[mime] ?? extensionOf(asset.fileName) ?? null;

  if (!ext) throw new UnsupportedImageError();
  if (asset.fileSize && asset.fileSize > MAX_BYTES) throw new ImageTooLargeError(asset.fileSize);

  return {
    uri: asset.uri,
    // Always rebuilt rather than trusting the picker's name, which can be
    // missing, or carry an extension the server rejects.
    name: `recipe.${ext}`,
    type: EXT_FOR_MIME[mime] ? mime : `image/${ext === 'jpg' ? 'jpeg' : ext}`,
    size: asset.fileSize,
  };
}

function extensionOf(fileName: string | null | undefined): string | null {
  const match = fileName?.toLowerCase().match(/\.(jpe?g|png|gif|webp)$/);
  if (!match) return null;
  return match[1] === 'jpeg' ? 'jpg' : match[1];
}

/**
 * Appends the image in the form each platform needs: React Native takes a
 * {uri, name, type} shape, while the web's FormData needs a real Blob.
 */
export async function appendImage(form: FormData, image: PickedImage): Promise<void> {
  if (Platform.OS === 'web') {
    const blob = await (await fetch(image.uri)).blob();
    if (blob.size > MAX_BYTES) throw new ImageTooLargeError(blob.size);
    form.append('image', blob, image.name);
    return;
  }

  form.append('image', {
    uri: image.uri,
    name: image.name,
    type: image.type,
  } as unknown as Blob);
}
