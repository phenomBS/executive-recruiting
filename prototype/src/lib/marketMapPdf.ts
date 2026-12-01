import { C, ClientLogo, assemblePages } from './calibrationBriefPdf';
import { toWinAnsi, wrap } from './simplePdf';
import { MARGIN, PAGE_H, PAGE_W, drawCard, drawFooter, drawHeader, newPage } from './pdfChrome';
import type { MappedCompany, ProjectMarketMapData } from '../data/projectMarketMapData';

export interface MarketMapPdfOptions {
  /** Title printed in each page header. */
  title: string;
  projectTitle: string;
  clientLogo?: ClientLogo | null;
  companyLogo?: ClientLogo | null;
}

const W = PAGE_W;
const H = PAGE_H;
const M = MARGIN;
const COVER_ROWS = 15;
const CANDIDATE_ROWS = 8;

function profileRows(co: MappedCompany): [string, string][] {
  return [
    ['Tier', co.tier],
    ['Industry', co.industry],
    ['Headquarters', co.headquarters],
    ['Stage', co.stage],
    ['Company size', co.employeeCount],
    ['Revenue', co.revenueScale],
    ['Status', co.poachStatus],
  ];
}

function drawProfile(cv: ReturnType<typeof newPage>, co: MappedCompany, x: number, top: number, w: number, h: number) {
  drawCard(cv, x, top, w, h, 'Company profile');
  let y = top + 38;
  for (const [label, value] of profileRows(co)) {
    cv.text(x + 12, y, label.toUpperCase(), 6.3, { bold: true, color: C.muted });
    cv.fit(x + 12, y + 11, value || 'Not specified', 8.5, w - 24, { color: C.ink });
    y += 27;
  }
  cv.line(x + 12, y - 4, x + w - 12, y - 4, C.border, 0.6);
  cv.text(x + 12, y + 10, 'WHY IT IS ON THE MAP', 6.3, { bold: true, color: C.muted });
  const room = Math.floor((top + h - 16 - (y + 22)) / 10.5);
  const lines = wrap(toWinAnsi(co.strategicRationale), 8, false, w - 24);
  const shown = lines.slice(0, Math.max(room, 1));
  if (lines.length > shown.length) shown[shown.length - 1] = `${shown[shown.length - 1].replace(/[ .,;:]+$/, '')}...`;
  shown.forEach((l, i) => cv.text(x + 12, y + 24 + i * 10.5, l, 8, { color: C.ink }));
}

function drawCandidates(cv: ReturnType<typeof newPage>, co: MappedCompany, x: number, top: number, w: number, h: number) {
  drawCard(cv, x, top, w, h, 'Candidates');
  cv.text(x + w - 12, top + 17, `${co.executives.length} mapped`, 6.8, { color: C.muted, align: 'right' });
  if (co.executives.length === 0) {
    cv.text(x + 12, top + 44, 'No candidates are mapped at this company yet.', 8.5, { color: C.muted });
    return;
  }

  const cols = { role: x + 12, emi: x + w - 190, match: x + w - 140, status: x + w - 92 };
  cv.text(cols.role, top + 36, 'CANDIDATE', 6.3, { bold: true, color: C.muted });
  cv.text(cols.emi, top + 36, 'EMI', 6.3, { bold: true, color: C.muted });
  cv.text(cols.match, top + 36, 'MATCH', 6.3, { bold: true, color: C.muted });
  cv.text(cols.status, top + 36, 'OUTREACH', 6.3, { bold: true, color: C.muted });
  cv.line(x + 12, top + 41, x + w - 12, top + 41, C.border, 0.6);

  const shown = co.executives.slice(0, CANDIDATE_ROWS);
  shown.forEach((e, i) => {
    const y = top + 58 + i * 36;
    cv.fit(cols.role, y, e.name, 9, cols.emi - cols.role - 10, { bold: true, color: C.ink });
    cv.fit(cols.role, y + 11, e.role, 7.2, cols.emi - cols.role - 10, { color: C.muted });
    cv.text(cols.emi, y + 4, String(e.mobilityScore), 9, { bold: true, color: C.navy2 });
    cv.text(cols.match, y + 4, `${e.matchScore}%`, 9, { bold: true, color: C.navy2 });
    cv.fit(cols.status, y + 4, e.outreachStatus, 7.4, 80, { color: C.ink });
    cv.line(x + 12, y + 20, x + w - 12, y + 20, C.border, 0.4);
  });
  const hidden = co.executives.length - shown.length;
  if (hidden > 0) cv.text(x + 12, top + h - 12, `+ ${hidden} more candidate${hidden === 1 ? '' : 's'} not shown`, 7, { color: C.muted });
}

/** A cover page that lists the companies and candidate counts, then one landscape page per company. */
export function buildMarketMapPdf(data: ProjectMarketMapData, o: MarketMapPdfOptions): Blob {
  const clientLogo = o.clientLogo ?? null;
  const companyLogo = o.companyLogo ?? null;
  const companies = data.companies;
  const candidateTotal = companies.reduce((sum, co) => sum + co.executives.length, 0);

  const pages: ReturnType<typeof newPage>[] = [];
  const coverCount = Math.max(1, Math.ceil(companies.length / COVER_ROWS));

  for (let p = 0; p < coverCount; p++) {
    const cv = newPage();
    drawHeader(cv, {
      title: o.title,
      subtitle: `Mandate: ${o.projectTitle}  |  Summary${coverCount > 1 ? ` ${p + 1} of ${coverCount}` : ''}`,
      clientLogo,
      companyLogo,
    });
    cv.text(M, 108, `${companies.length} ${companies.length === 1 ? 'company' : 'companies'} and ${candidateTotal} ${candidateTotal === 1 ? 'candidate' : 'candidates'}`, 20, { bold: true, color: C.ink });
    cv.text(M, 124, `Market map for ${o.projectTitle}`, 8.5, { color: C.muted });

    const top = 138;
    const bottom = H - 28;
    drawCard(cv, M, top, W - M * 2, bottom - top, 'Companies on the map');
    const x = M + 12;
    const right = W - M - 12;
    cv.text(x, top + 36, 'COMPANY', 6.3, { bold: true, color: C.muted });
    cv.text(x + 250, top + 36, 'TIER', 6.3, { bold: true, color: C.muted });
    cv.text(x + 330, top + 36, 'INDUSTRY', 6.3, { bold: true, color: C.muted });
    cv.text(right, top + 36, 'CANDIDATES', 6.3, { bold: true, color: C.muted, align: 'right' });
    cv.line(x, top + 41, right, top + 41, C.border, 0.6);
    companies.slice(p * COVER_ROWS, (p + 1) * COVER_ROWS).forEach((co, i) => {
      const y = top + 58 + i * 22;
      cv.fit(x, y, co.name, 9, 240, { bold: true, color: C.ink });
      cv.text(x + 250, y, co.tier, 8, { color: C.ink });
      cv.fit(x + 330, y, co.industry, 8, 260, { color: C.muted });
      cv.text(right, y, String(co.executives.length), 9, { bold: true, color: C.navy2, align: 'right' });
      cv.line(x, y + 8, right, y + 8, C.border, 0.4);
    });
    drawFooter(cv, !!companyLogo);
    pages.push(cv);
  }

  companies.forEach((co, i) => {
    const cv = newPage();
    drawHeader(cv, {
      title: o.title,
      subtitle: `Mandate: ${o.projectTitle}  |  Company ${i + 1} of ${companies.length}`,
      clientLogo,
      companyLogo,
    });
    cv.fit(M, 108, co.name, 22, 560, { bold: true, color: C.ink });
    cv.fit(M, 124, `${co.industry}  |  ${co.headquarters}`, 8.5, 560, { color: C.muted });

    const top = 138;
    const bottom = H - 28;
    const leftW = 252;
    drawProfile(cv, co, M, top, leftW, bottom - top);
    drawCandidates(cv, co, M + leftW + 10, top, W - M * 2 - leftW - 10, bottom - top);
    drawFooter(cv, !!companyLogo);
    pages.push(cv);
  });

  pages.forEach((cv, i) => cv.text(W / 2, H - 14, `Page ${i + 1} of ${pages.length}`, 6.8, { color: C.muted, align: 'center' }));

  // Image names follow `assemble`: Im1 is the client logo when present, otherwise the company logo.
  return assemblePages(pages, clientLogo ?? companyLogo, clientLogo && companyLogo ? companyLogo : null);
}
