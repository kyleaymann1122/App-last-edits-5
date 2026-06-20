import type * as ImagePicker from 'expo-image-picker';

/**
 * Convert a picked image asset into a persistable URI.
 * On web, ImagePicker returns ephemeral `blob:` URIs that break after reload,
 * so we store a base64 data URI instead. Videos (no base64) fall back to uri.
 */
export function assetToPersistableUri(asset: ImagePicker.ImagePickerAsset): string {
  if (asset.base64) {
    const mime = asset.mimeType || 'image/jpeg';
    return `data:${mime};base64,${asset.base64}`;
  }
  return asset.uri;
}
