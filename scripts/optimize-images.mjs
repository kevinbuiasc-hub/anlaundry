import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const siteOrigin = 'https://www.anlaundry.com';
const htmlRoots = ['index.html', 'blog', 'gioi-thieu'];
const rasterExtensions = new Set(['.jpg', '.jpeg', '.png']);
const stats = { pages: 0, converted: 0, dimensioned: 0, skipped: 0 };

async function collectHtml(entry) {
  const full = path.join(root, entry);
  const stat = await fs.stat(full);
  if (stat.isFile()) return full.endsWith('.html') ? [full] : [];
  const found = [];
  for (const item of await fs.readdir(full, { withFileTypes: true })) {
    if (item.name === 'node_modules' || item.name === '.git') continue;
    const child = path.join(full, item.name);
    if (item.isDirectory()) found.push(...await collectHtml(path.relative(root, child)));
    else if (item.isFile() && item.name.endsWith('.html')) found.push(child);
  }
  return found;
}

function getLocalImage(src, htmlFile) {
  if (!src || /^(?:data:|blob:)/i.test(src)) return null;
  let url;
  try { url = new URL(src.replaceAll('&amp;', '&'), siteOrigin); } catch { return null; }
  if (url.origin !== siteOrigin) return null;
  const decoded = decodeURIComponent(url.pathname);
  const absolute = decoded.startsWith('/')
    ? path.join(root, decoded.slice(1))
    : path.resolve(path.dirname(htmlFile), decoded);
  return { absolute };
}

function setAttr(tag, name, value) {
  const pattern = new RegExp('\\\\s' + name + '=(["\\\\x27])[^"\\\\x27]*\\\\1', 'i');
  if (pattern.test(tag)) return tag.replace(pattern, ` ${name}="${value}"`);
  const closing = tag.endsWith('/>') ? ' />' : '>';
  return tag.replace(/\\s*\\/?>(\s*)$/, ` ${name}="${value}"${closing}`);
}

for (const entry of htmlRoots) {
  for (const htmlFile of await collectHtml(entry)) {
    const originalHtml = await fs.readFile(htmlFile, 'utf8');
    const originalTags = [...originalHtml.matchAll(/<img\\b[^>]*>/gi)].map(match => match[0]);
    const replacements = [];
    let firstContentImage = true;

    for (const originalTag of originalTags) {
      let tag = originalTag;
      const srcMatch = tag.match(/\\bsrc=(["\\x27])([^"\\x27]+)\\1/i);
      if (!srcMatch) { replacements.push([originalTag, tag]); continue; }
      const originalSrc = srcMatch[2];
      const isTrackingPixel = /facebook\\.com\\/tr\\?/i.test(originalSrc);
      const isLogo = /logo/i.test(originalSrc);
      if (isTrackingPixel) { replacements.push([originalTag, tag]); continue; }

      const local = getLocalImage(originalSrc, htmlFile);
      if (local && rasterExtensions.has(path.extname(local.absolute).toLowerCase())) {
        try {
          await fs.access(local.absolute);
          const outputFile = local.absolute.replace(/\\.(?:jpe?g|png)$/i, '.webp');
          if (outputFile !== local.absolute) {
            await sharp(local.absolute)
              .rotate()
              .resize({ width: 1800, height: 1800, fit: 'inside', withoutEnlargement: true })
              .webp({ quality: 82, effort: 5 })
              .toFile(outputFile);
            stats.converted++;
          }
          const metadata = await sharp(outputFile).metadata();
          if (metadata.width && metadata.height) {
            tag = setAttr(tag, 'width', metadata.width);
            tag = setAttr(tag, 'height', metadata.height);
            stats.dimensioned++;
          }
          const nextSrc = originalSrc.replace(/\\.(?:jpe?g|png)(?=([?#]|$))/i, '.webp');
          tag = tag.replace(srcMatch[0], `src="${nextSrc}"`);
        } catch (error) {
          stats.skipped++;
          console.warn(`Image optimization skipped: ${path.relative(root, local.absolute)} — ${error.message}`);
        }
      }

      if (isLogo) {
        tag = tag.replace(/\\sfetchpriority=(["\\x27])high\\1/i, '');
      } else if (firstContentImage) {
        tag = setAttr(tag, 'loading', 'eager');
        tag = setAttr(tag, 'fetchpriority', 'high');
        firstContentImage = false;
      } else {
        if (!/\\bloading=/i.test(tag)) tag = setAttr(tag, 'loading', 'lazy');
        tag = tag.replace(/\\sfetchpriority=(["\\x27])high\\1/i, '');
      }
      if (!/\\bdecoding=/i.test(tag)) tag = setAttr(tag, 'decoding', 'async');
      replacements.push([originalTag, tag]);
    }

    let html = originalHtml;
    let cursor = 0;
    for (const [oldTag, newTag] of replacements) {
      const position = html.indexOf(oldTag, cursor);
      if (position === -1) continue;
      html = html.slice(0, position) + newTag + html.slice(position + oldTag.length);
      cursor = position + newTag.length;
    }
    if (html !== originalHtml) await fs.writeFile(htmlFile, html);
    stats.pages++;
  }
}

console.log(JSON.stringify(stats, null, 2));
