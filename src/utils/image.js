export const POSTER_IMAGE_MAX_BYTES = 2 * 1024 * 1024;

function numberOption(value, fallback, minimum = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(minimum, number) : fallback;
}

export function dataUrlByteSize(value) {
  const match = /^data:[^;,]+;base64,(.*)$/s.exec(String(value || ""));
  if (!match) return 0;
  const base64 = match[1].replace(/\s/g, "");
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

export async function compressImage(file, options = {}) {
  if (!file) throw new Error("请选择图片。");
  if (!file.type.startsWith("image/")) throw new Error("请选择图片文件。");
  const maxWidth = numberOption(options.maxWidth, 720, 1);
  const maxHeight = numberOption(options.maxHeight, 1000, 1);
  const initialQuality = Math.min(
    0.95,
    numberOption(options.quality, 0.84, 0.1)
  );
  const minQuality = Math.min(
    initialQuality,
    numberOption(options.minQuality, 0.58, 0.1)
  );
  const maxBytes = numberOption(
    options.maxBytes,
    Number.POSITIVE_INFINITY,
    1
  );
  const image = await loadImage(file);
  const ratio = Math.min(
    1,
    maxWidth / image.naturalWidth,
    maxHeight / image.naturalHeight
  );
  let width = Math.max(1, Math.round(image.naturalWidth * ratio));
  let height = Math.max(1, Math.round(image.naturalHeight * ratio));
  let result = renderJpeg(image, width, height, initialQuality);

  if (dataUrlByteSize(result) <= maxBytes) return result;

  for (let scaleAttempt = 0; scaleAttempt < 4; scaleAttempt += 1) {
    let quality =
      scaleAttempt === 0
        ? Math.max(minQuality, initialQuality - 0.08)
        : Math.min(initialQuality, 0.78);
    for (
      let qualityAttempt = 0;
      qualityAttempt < 6;
      qualityAttempt += 1
    ) {
      result = renderJpeg(image, width, height, quality);
      if (dataUrlByteSize(result) <= maxBytes) return result;
      if (quality <= minQuality) break;
      quality = Math.max(minQuality, quality - 0.08);
    }
    const nextWidth = Math.max(1, Math.round(width * 0.82));
    const nextHeight = Math.max(1, Math.round(height * 0.82));
    if (nextWidth === width && nextHeight === height) break;
    width = nextWidth;
    height = nextHeight;
  }

  throw new Error("图片压缩后仍超过 2MB，请更换图片后重试。");
}

function renderJpeg(image, width, height, quality) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("当前浏览器无法处理图片，请更换浏览器后重试。");
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);
  const result = canvas.toDataURL("image/jpeg", quality);
  if (!result.startsWith("data:image/jpeg;base64,")) {
    throw new Error("图片处理失败，请更换图片后重试。");
  }
  return result;
}

async function loadImage(file) {
  const url = URL.createObjectURL(file);
  try {
    return await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("图片读取失败，请更换图片后重试。"));
      image.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}
