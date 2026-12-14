import apiClient from './client';

interface ImageUploadResponse {
  success: boolean;
  message: string;
  imageUrl: string;
}

// Step 1: upload the raw file (multipart). Returns the stored image URL/filename.
export const uploadImageFile = (file: File): Promise<string> => {
  const form = new FormData();
  form.append('file', file);
  // Let axios/browser set multipart/form-data with the correct boundary.
  return apiClient
    .post<ImageUploadResponse>('/images/upload', form)
    .then((r) => r.data.imageUrl);
};

export interface AttachImage {
  imageType: string;
  imageUrl: string;
}

// Step 2: attach uploaded image(s) to an order item.
export const attachOrderImages = (orderUid: string, orderItemUid: string, images: AttachImage[]) =>
  apiClient.post('/order-images', { orderUid, orderItemUid, images }).then((r) => r.data);

export const deleteOrderImage = (uid: string) =>
  apiClient.delete(`/order-images/${uid}`).then((r) => r.data);
