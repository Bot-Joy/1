/* 五洲观澜 · 本国真实完整原版 PDF 卷案辅助模块
 * 严禁切割 PDF 或提前摘段剧透；点选任意文件即从封面/整本原样载入完整原版 PDF。
 */
'use strict';

function getCountryDocuments(c) {
  return (c && Array.isArray(c.documents)) ? c.documents : [];
}

function getActiveDocument(c, docId) {
  const docs = getCountryDocuments(c);
  if (!docs.length) return null;
  if (docId) {
    const found = docs.find(d => d.sourceId === docId);
    if (found) return found;
  }
  return docs.find(d => d.sourceId === c.defaultDocId) || docs[0];
}

function getDocumentFullHref(doc) {
  if (!doc) return '';
  return String(doc.fullHref || doc.href || '').split('#')[0];
}

function getDocumentViewerHref(doc) {
  const base = getDocumentFullHref(doc);
  if (!base) return '';
  return `${base}#navpanes=0&view=FitH`;
}

function getDocumentChipLabel(doc) {
  if (!doc) return '原版 PDF';
  if (doc.isSingleCountry) {
    const span = doc.period && doc.period !== String(doc.year) ? doc.period : (doc.year ? String(doc.year) : '');
    return span ? `单国 ${span}` : '单国原件';
  }
  if (String(doc.sourceId || '').startsWith('who-')) {
    return `WHO ${doc.year || 2023}`;
  }
  return `ITF ${doc.year || ''}`.trim();
}

function formatPdfSize(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return '';
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(n / 1024))} KB`;
}
