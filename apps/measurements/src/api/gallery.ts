import apiClient from './client';

// Image gallery — all order images for the boutique, grouped by order (customer + date),
// so an admin can find which customer an unidentified piece of fabric belongs to. Admin-only
// (gallery:view). Paginated by ORDER, newest first; URLs are already fresh/usable.

export interface GalleryImage {
  uid: string;
  imageType: string;
  imageUrl: string;
}

export interface GalleryOrder {
  orderUid: string;
  orderNumber: number | null;
  customerName: string;
  orderDate: string; // ISO datetime
  images: GalleryImage[];
}

export interface GalleryPage {
  content: GalleryOrder[];
  pageNumber: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
  hasNext: boolean;
  hasPrevious: boolean;
}

export const getGallery = (pageNo = 0, pageSize = 10) =>
  apiClient
    .get<GalleryPage>('/orders/gallery', { params: { pageNo, pageSize } })
    .then((r) => r.data);
