import fs from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve('lighthouse-reports');
const reports = [];

async function walk(dir) {
  let entries;
  try { entries = await fs.readdir(dir, { withFileTypes: true }); } catch { return; }
  for (const entry of entries) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(file);
    else if (entry.isFile() && entry.name.endsWith('.json')) {
      try {
        const report = JSON.parse(await fs.readFile(file, 'utf8'));
        if (report.audits && report.categories) reports.push({ file, report });
      } catch {}
    }
  }
}

function metric(audits, id) {
  const item = audits[id];
  if (!item) return null;
  return {
    value: item.numericValue == null ? null : Math.round(item.numericValue),
    unit: item.numericUnit || null,
    display: item.displayValue || null,
    score: item.score
  };
}

function items(audits, id, limit = 4) {
  const rows = audits[id]?.details?.items || [];
  return rows.slice(0, limit).map(row => ({
    url: row.url || row.node?.snippet || row.node?.nodeLabel || null,
    wastedMs: row.wastedMs == null ? null : Math.round(row.wastedMs),
    wastedBytes: row.wastedBytes == null ? null : row.wastedBytes,
    totalBytes: row.totalBytes == null ? null : row.totalBytes
  }));
}

await walk(root);
if (!reports.length) {
  console.error('No Lighthouse JSON reports found in ' + root);
  process.exitCode = 1;
} else {
  for (const { file, report } of reports) {
    const audits = report.audits;
    const lcpNode = audits['largest-contentful-paint-element']?.details?.items?.[0]?.node;
    console.log(JSON.stringify({
      report: path.relative(process.cwd(), file),
      url: report.finalDisplayedUrl || report.requestedUrl,
      performanceScore: report.categories.performance?.score == null ? null : Math.round(report.categories.performance.score * 100),
      FCP: metric(audits, 'first-contentful-paint'),
      LCP: metric(audits, 'largest-contentful-paint'),
      CLS: metric(audits, 'cumulative-layout-shift'),
      TBT: metric(audits, 'total-blocking-time'),
      speedIndex: metric(audits, 'speed-index'),
      LCPElementDetails: audits['largest-contentful-paint-element']?.details?.items?.[0] || null,
      LCPDiscoveryDetails: audits['lcp-discovery-insight']?.details?.items?.[0] || null,
      LCPElement: lcpNode ? {
        label: lcpNode.nodeLabel || null,
        selector: lcpNode.selector || null,
        snippet: lcpNode.snippet || null
      } : null,
      renderBlocking: items(audits, 'render-blocking-resources'),
      unoptimizedImages: items(audits, 'uses-optimized-images'),
      modernImageOpportunities: items(audits, 'modern-image-formats'),
      fontDisplayOpportunities: items(audits, 'font-display'),
      thirdPartyWork: items(audits, 'third-party-summary', 10),
      mainThreadWork: items(audits, 'mainthread-work-breakdown', 10),
      scriptBootup: items(audits, 'bootup-time', 10),
      longTasks: items(audits, 'long-tasks', 10),
      unusedJavaScript: items(audits, 'unused-javascript', 10)
    }));
  }
}
