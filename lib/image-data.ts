const maxEdge = 1920;
const quality = 0.82;

/** 올리기 전에 긴 변 1920px, WebP로 줄입니다. 움직이는 GIF와 SVG는 그대로 둡니다. */
export function readImageFile(file: File) {
  return new Promise<Blob>((resolve, reject) => {
    if (/image\/(gif|svg\+xml)/i.test(file.type)) {
      resolve(file);
      return;
    }
    const source = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(source);
      const longest = Math.max(image.width, image.height);
      const scale = Math.min(1, maxEdge / longest);
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext("2d");
      if (!context) {
        reject(new Error("canvas"));
        return;
      }
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      encode(canvas, "image/webp")
        .then((blob) => (blob?.type === "image/webp" ? blob : encode(canvas, "image/jpeg")))
        .then((blob) => {
          if (!blob) {
            reject(new Error("blob"));
            return;
          }
          const small = scale === 1 && /image\/(jpeg|png|webp)/i.test(file.type) && file.size <= blob.size;
          resolve(small ? file : blob);
        })
        .catch(reject);
    };
    image.onerror = () => {
      URL.revokeObjectURL(source);
      reject(new Error("image"));
    };
    image.src = source;
  });
}

function encode(canvas: HTMLCanvasElement, type: string) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}
