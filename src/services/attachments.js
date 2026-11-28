import { isApiMode } from "@/config/runtime";
import { fileApi } from "@/services/api";

const DB_NAME = "pku_vue_attachments";
const DB_VERSION = 1;
const STORE = "files";

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error("当前浏览器不支持附件存储。"));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function putAttachment(file) {
  if (isApiMode()) {
    const target = await fileApi.upload(file, { scope: "appointment-plan" });
    return {
      key: target.fileId,
      fileId: target.fileId,
      url: target.publicUrl,
      name: file.name,
      size: file.size,
      type: file.type || guessType(file.name),
      uploadedAt: new Date().toISOString()
    };
  }
  const db = await openDatabase();
  const key = `file-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  await new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE, "readwrite");
    transaction.objectStore(STORE).put(file, key);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
  db.close();
  return {
    key,
    name: file.name,
    size: file.size,
    type: file.type || guessType(file.name),
    uploadedAt: new Date().toISOString()
  };
}

export async function getAttachment(key) {
  const db = await openDatabase();
  const blob = await new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE, "readonly");
    const request = transaction.objectStore(STORE).get(key);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
  db.close();
  return blob;
}

export async function removeAttachment(key) {
  const db = await openDatabase();
  await new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE, "readwrite");
    transaction.objectStore(STORE).delete(key);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
  db.close();
}

export async function openAttachment(attachment) {
  if (isApiMode()) {
    const direct = attachment.url || attachment.publicUrl;
    if (direct) {
      const opened = window.open(direct, "_blank", "noopener,noreferrer");
      if (!opened) throw new Error("浏览器拦截了新窗口，请允许弹窗后重试。");
      return { mode: "preview", url: direct };
    }
    if (attachment.fileId || attachment.key) {
      const payload = await fileApi.signedUrl(attachment.fileId || attachment.key);
      const url =
        payload?.url || payload?.downloadUrl || payload?.data?.url || "";
      if (!url) throw new Error("附件地址已失效，请重新上传。");
      const opened = window.open(url, "_blank", "noopener,noreferrer");
      if (!opened) throw new Error("浏览器拦截了新窗口，请允许弹窗后重试。");
      return { mode: "preview", url };
    }
    throw new Error("附件信息不完整，请重新上传。");
  }
  const blob = await getAttachment(attachment.key);
  if (!blob) throw new Error("附件内容已失效，请重新上传。");
  const typedBlob = new Blob([blob], {
    type: attachment.type || blob.type || guessType(attachment.name)
  });
  const url = URL.createObjectURL(typedBlob);
  if (/pdf$/i.test(attachment.name) || typedBlob.type === "application/pdf") {
    const opened = window.open(url, "_blank", "noopener,noreferrer");
    if (!opened) throw new Error("浏览器拦截了新窗口，请允许弹窗后重试。");
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    return { mode: "preview", url };
  }
  const link = document.createElement("a");
  link.href = url;
  link.download = attachment.name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  return { mode: "download", url };
}

export function formatFileSize(bytes) {
  if (!bytes) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.ceil(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function guessType(name) {
  if (/pdf$/i.test(name)) return "application/pdf";
  if (/pptx$/i.test(name)) {
    return "application/vnd.openxmlformats-officedocument.presentationml.presentation";
  }
  if (/ppt$/i.test(name)) return "application/vnd.ms-powerpoint";
  return "application/octet-stream";
}
