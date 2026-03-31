export type MediaCategory =
  | "image"
  | "video"
  | "audio"
  | "document"
  | "text"
  | "code"
  | "archive"
  | "binary";

export type MediaInfo = {
  category: MediaCategory;
  label: string;
};

const IMAGE_EXT = ["jpg","jpeg","png","gif","webp","svg","bmp","tiff","ico","avif"];
const VIDEO_EXT = ["mp4","webm","mov","mkv","avi","m4v","flv","wmv","ogv"];
const AUDIO_EXT = ["mp3","wav","ogg","aac","flac","m4a"];
const ARCHIVE_EXT = ["zip","tar","gz","bz2","7z","rar"];
const CODE_EXT = [
  "txt","md","json","yml","yaml","xml","csv","log",
  "js","ts","tsx","jsx","css","scss","less","html","sh","py","rb","go","rs","java","kt","swift","c","cpp","h","hpp"
];

export function classifyObject(name: string, contentType?: string): MediaInfo {
  const ext = (name.split(".").pop() || "").toLowerCase();
  const ct = (contentType || "").toLowerCase();

  if (ct.startsWith("image/") || IMAGE_EXT.includes(ext)) return { category: "image", label: "Image" };
  if (ct.startsWith("video/") || VIDEO_EXT.includes(ext)) return { category: "video", label: "Video" };
  if (ct.startsWith("audio/") || AUDIO_EXT.includes(ext)) return { category: "audio", label: "Audio" };

  if (ext === "pdf" || ct === "application/pdf") return { category: "document", label: "PDF Document" };
  if (["doc","docx"].includes(ext)) return { category: "document", label: "Word Document" };
  if (["ppt","pptx"].includes(ext)) return { category: "document", label: "PowerPoint" };
  if (["xls","xlsx"].includes(ext)) return { category: "document", label: "Excel" };

  if (ARCHIVE_EXT.includes(ext)) return { category: "archive", label: "Archive" };
  if (ct.startsWith("text/") || CODE_EXT.includes(ext)) {
    const isCode = CODE_EXT.includes(ext) && ext !== "txt";
    return { category: isCode ? "code" : "text", label: isCode ? "Code" : "Text" };
  }
  return { category: "binary", label: "Binary" };
}

export function isOfficeDoc(name: string): boolean {
  const ext = (name.split(".").pop() || "").toLowerCase();
  return ["doc","docx","ppt","pptx","xls","xlsx"].includes(ext);
}

/**
 * Get MIME type from file extension for use in video/audio type attributes
 */
export function getMimeType(filename: string): string | undefined {
  const ext = (filename.split(".").pop() || "").toLowerCase();
  
  // Video MIME types
  const videoMimes: Record<string, string> = {
    mp4: "video/mp4",
    webm: "video/webm",
    mov: "video/quicktime",
    mkv: "video/mp4",
    avi: "video/mp4",
    m4v: "video/x-m4v",
    flv: "video/x-flv",
    wmv: "video/x-ms-wmv",
    ogv: "video/ogg",
  };
  
  // Audio MIME types
  const audioMimes: Record<string, string> = {
    mp3: "audio/mpeg",
    wav: "audio/wav",
    ogg: "audio/ogg",
    aac: "audio/aac",
    flac: "audio/flac",
    m4a: "audio/mp4",
  };
  
  return videoMimes[ext] || audioMimes[ext];
}
