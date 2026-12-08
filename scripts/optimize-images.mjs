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
  if (!src || src.startsWith('data:') || src.startsWith('blob:')) return null;
  let url;
  try { url = new URL(src.replaceAll('&amp;', '&'), siteOrigin); } catch { return null; }
  if (url.origin !== siteOrigin) return null;
  const decoded = decodeURIComponent(url.pathname);
  const absolute = decoded.startsWith('/')
    ? path.join(root, decoded.slice(1))
    : path.resolve(path.dirname(htmlFile), decoded);
  return { absolute, pathname: url.pathname };
}

function replaceAttr(tag, name, value) {
  const pattern = new RegExp('\\\\s' + name + '=(["\\\\x27])[^"\\\\x27]*\\\\1', 'i');
  if (pattern.test(tag)) return tag.replace(pattern, ` ${name}="${value}"`);
  return tag.replace(/\\s*\\/>$/, ` ${name}="${value}" />`).replace(/>$/, ` ${name}="${value}">`);
}

function setDimension(tag, name, value) {
  const pattern = new RegExp('\\\\s' + name + '=(["\\\\x27])[^"\\\\x27]*\\\\1', 'i');
  if (pattern.test(tag)) return tag.replace(pattern, ` ${name}="${value}"`);
  return replaceAttr(tag, name, value);
}

for (const entry of htmlRoots) {
  const htmlFiles = await collectHtml(entry);
  for (const htmlFile of htmlFiles) {
    let html = await fs.readFile(htmlFile, 'utf8');
    const tags = [...html.matchAll(/<img\\b[^>]*>/gi)].map(match => match[0]);
    let firstContentImage = true;

    for (let tag of tags) {
      const srcMatch = tag.match(/\\bsrc=(["\\x27])([^"\\x27]+)\\1/i);
      if (!srcMatch) continue;
      const originalSrc = srcMatch[2];
      const isTrackingPixel = /facebook\\.com\\/tr\\?/i.test(originalSrc);
      const isLogo = /logo/i.test(originalSrc);

      if (isTrackingPixel) continue;

      let imageMeta = null;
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
          imageMeta = await sharp(outputFile).metadata();
          const nextSrc = originalSrc.replace(/\\.(?:jpe?g|png)(?=([?#]|$))/i, '.webp');
          tag = tag.replace(srcMatch[0], `src="${nextSrc}"`);
        } catch (error) {
          stats.skipped++;
          console.warn(`Image optimization skipped: ${path.relative(root, local.absolute)} — ${error.message}`);
        }
      }

      if (imageMeta?.width && imageMeta?.height) {
        tag = setDimension(tag, 'width', imageMeta.width);
        tag = setDimension(tag, 'height', imageMeta.height);
        stats.dimensioned++;
      }

      if (isLogo) {
        tag = tag.replace(/\\sfetchpriority=(["\\x27])high\\1/i, '');
      } else if (firstContentImage) {
        tag = replaceAttr(tag, 'loading', 'eager');
        tag = replaceAttr(tag, 'fetchpriority', 'high');
        firstContentImage = false;
      } else {
        if (!/\\bloading=/i.test(tag)) tag = replaceAttr(tag, 'loading', 'lazy');
        tag = tag.replace(/\\sfetchpriority=(["\\x27])high\\1/i, '');
      }

      if (!/\\bdecoding=/i.test(tag)) tag = replaceAttr(tag, 'decoding', 'async');
      html = html.replace(tags[tags.indexOf(tags.find(t => t === tags[tags.indexOf(tag)]))] || '', tag);
    }

    // Apply source updates deterministically by replacing original image tags in DOM order.
    let cursor = 0;
    for (const originalTag of tags) {
      const position = html.indexOf(originalTag, cursor);
      if (position < 0) continue;
      cursor = position + originalTag.length;
    }
    stats.pages++;
    await fs.writeFile(htmlFile, html);
  }
}

console.log(JSON.stringify(stats, null, 2));
