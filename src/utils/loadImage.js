/**
 * loadImage — helper untuk load gambar URL → data URL (base64).
 *
 * Dipakai untuk jsPDF.addImage() yang butuh data URL string,
 * bukan URL biasa.
 *
 * Flow: fetch(URL) → blob → FileReader.readAsDataURL → string base64.
 *
 *   const data = await loadImageAsDataUrl("/path/to/logo.png");
 *   doc.addImage(data, "PNG", 14, 10, 20, 20);
 */
export async function loadImageAsDataUrl(url) {
    const response = await fetch(url);
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
}
