const MAX_SIDE = 480;
const MAX_FILE_BYTES = 20 * 1024 * 1024;

/**
 * ממיר תמונה שהמשתמש בחר לתמונה מוקטנת ומוטמעת (data URL), כדי שתישמר
 * במכשיר, תעבוד בלי רשת ותיכנס לקובץ הגיבוי. תמונה מוקטנת שוקלת עשרות KB.
 */
export async function fileToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('הקובץ אינו תמונה');
  if (file.size > MAX_FILE_BYTES) throw new Error('התמונה גדולה מדי');

  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('לא ניתן לקרוא את התמונה'));
      element.src = url;
    });
    const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('לא ניתן לעבד את התמונה');
    // רקע לבן, כי JPEG לא תומך בשקיפות
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.75);
  } finally {
    URL.revokeObjectURL(url);
  }
}
