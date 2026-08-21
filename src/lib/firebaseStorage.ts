import { ref, uploadBytes, uploadString, getDownloadURL } from 'firebase/storage';
import { storage } from './firebase';

/**
 * Upload an image file, blob, or base64 data-URL to Firebase Storage
 * and return the public downloadable HTTPS URL.
 * 
 * @param imageData - File object, Blob, or base64 dataURL string ('data:image/jpeg;base64,...')
 * @param folder - destination folder in Firebase storage (default: 'reports')
 * @returns Download URL from Firebase Storage
 */
export async function uploadReportImageToFirebaseStorage(
  imageData: File | Blob | string,
  folder: string = 'reports'
): Promise<string> {
  if (!imageData) return '';

  try {
    const timestamp = Date.now();
    const randomSuffix = Math.random().toString(36).substring(2, 8);
    const fileName = `report_${timestamp}_${randomSuffix}.jpg`;
    const storageRef = ref(storage, `${folder}/${fileName}`);

    if (typeof imageData === 'string') {
      if (imageData.startsWith('data:')) {
        // Base64 Data URL upload
        const uploadResult = await uploadString(storageRef, imageData, 'data_url', {
          contentType: imageData.split(';')[0].replace('data:', '') || 'image/jpeg',
        });
        const downloadUrl = await getDownloadURL(uploadResult.ref);
        return downloadUrl;
      } else if (imageData.startsWith('http://') || imageData.startsWith('https://')) {
        // Already a remote URL (e.g. Unsplash preset image)
        return imageData;
      } else {
        // Raw string
        return imageData;
      }
    } else {
      // File or Blob upload
      const uploadResult = await uploadBytes(storageRef, imageData, {
        contentType: (imageData as any).type || 'image/jpeg',
      });
      const downloadUrl = await getDownloadURL(uploadResult.ref);
      return downloadUrl;
    }
  } catch (storageError: any) {
    console.warn('Firebase Storage upload notice (falling back gracefully):', storageError);
    // If Firebase Storage is not yet enabled or rules are restricted, return the source dataURL so user never loses image
    if (typeof imageData === 'string') {
      return imageData;
    }
    return '';
  }
}
