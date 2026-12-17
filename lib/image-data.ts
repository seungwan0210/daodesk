const maxEdge = 2400;

/** 큰 사진만 줄입니다. 이미 작은 파일은 다시 압축하지 않아 선명도를 유지합니다. */
export function readImageFile(file: File) {
  return new Promise<Blob>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        const longest = Math.max(image.width, image.height);
        if (longest <= maxEdge && /image\/(jpeg|png|webp)/i.test(file.type)) {
          resolve(file);
          return;
        }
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
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else reject(new Error("blob"));
          },
          "image/jpeg",
          0.92,
        );
      };
      image.onerror = () => reject(new Error("image"));
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
