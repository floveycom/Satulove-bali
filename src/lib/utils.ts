import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function fixImageUrl(url: string | undefined): string | undefined {
  if (!url) return url;
  
  // Handle Google Drive Links
  if (url.includes('drive.google.com')) {
    const fileId = url.match(/\/d\/([^/]+)/)?.[1] || url.match(/id=([^&]+)/)?.[1];
    if (fileId) {
      // Use the reliable thumbnail/view link that works in img tags for public files
      return `https://lh3.googleusercontent.com/d/${fileId}`;
    }
  }

  // Handle Dropbox Links
  if (url.includes('dropbox.com')) {
    return url.replace('www.dropbox.com', 'dl.dropboxusercontent.com').replace('?dl=0', '');
  }

  return url;
}
