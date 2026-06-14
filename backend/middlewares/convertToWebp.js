const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

// Convertit une image uploadée en WebP optimisé (et la redimensionne si trop grande).
// Met à jour file.filename/file.path pour que le contrôleur stocke le chemin .webp.
async function convertOne(file) {
  if (!file || !file.path) return;
  const ext = path.extname(file.filename || '').toLowerCase();
  if (ext === '.webp') return; // déjà optimisé

  const dir = path.dirname(file.path);
  const baseNoExt = path.basename(file.filename, path.extname(file.filename));
  const webpName = baseNoExt + '.webp';
  const webpPath = path.join(dir, webpName);

  try {
    await sharp(file.path)
      .rotate() // respecte l'orientation EXIF
      .resize({ width: 1200, height: 1200, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 78 })
      .toFile(webpPath);
    // Supprimer l'original (jpg/png) une fois le webp créé
    fs.unlink(file.path, () => {});
    file.filename = webpName;
    file.path = webpPath;
    file.mimetype = 'image/webp';
  } catch (e) {
    // En cas d'échec de conversion, on garde l'original (ne casse pas l'upload)
    console.error('[convertToWebp] échec pour', file.filename, e.message);
  }
}

module.exports = async function convertToWebp(req, res, next) {
  try {
    if (req.file) await convertOne(req.file);
    if (req.files) {
      if (Array.isArray(req.files)) {
        for (const f of req.files) await convertOne(f);
      } else {
        for (const key of Object.keys(req.files)) {
          for (const f of req.files[key]) await convertOne(f);
        }
      }
    }
    next();
  } catch (e) {
    next(e);
  }
};
