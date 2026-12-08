import { getCloudinaryConfig } from '@/config/cloudinary';

export interface CloudinaryUploadResponse {
  secure_url?: string;
  public_id?: string;
  asset_id?: string;
  error?: {
    message?: string;
  };
}

interface UploadImageOptions {
  folder?: string;
  base64?: string;
  mimeType?: string;
}

export const uploadImageToCloudinary = async (
  imageUri: string,
  options: UploadImageOptions = {},
): Promise<string> => {
  const { uploadPreset, uploadUrl } = getCloudinaryConfig();
  const formData = new FormData();
  const { base64, mimeType = 'image/jpeg' } = options;

  if (!base64) {
    throw new Error('The selected image data is unavailable. Please choose the image again.');
  }

  formData.append('file', `data:${mimeType};base64,${base64}`);
  formData.append('upload_preset', uploadPreset);

  if (options.folder) {
    formData.append('folder', options.folder);
  }

  const response = await fetch(uploadUrl, {
    method: 'POST',
    body: formData,
  });

  const result = (await response.json()) as CloudinaryUploadResponse;

  if (!response.ok) {
    throw new Error(result.error?.message ?? 'Cloudinary image upload failed.');
  }

  if (!result.secure_url) {
    throw new Error('Cloudinary did not return a secure URL.');
  }

  console.log('Cloudinary secure_url:', result.secure_url);

  return result.secure_url;
};