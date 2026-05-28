import { useState, useCallback, useRef } from 'react';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  Sun, Moon, Zap, Upload, RotateCcw,
  DollarSign, TrendingUp, Clock, Users, Target, BarChart3,
  MessageSquare, AlertTriangle, CheckCircle2,
  Loader2, ArrowRight, FileText, Download, X
} from 'lucide-react';
import { analyzeWithClaude } from '../lib/analyzeWithClaude';
import ScoreRing from './ScoreRing';
import MetricCard from './MetricCard';
import RedFlagItem from './RedFlagItem';

const VERDICTS = {
  PASS: { label: 'Strong Pass', color: 'text-emerald-400', bg: 'bg-emerald-500/15 border-emerald-500/30', dot: 'bg-emerald-400' },
  WATCH: { label: 'Watch List', color: 'text-blue-400', bg: 'bg-blue-500/15 border-blue-500/30', dot: 'bg-blue-400' },
  PASS_WITH_CONCERNS: { label: 'Pass w/ Concerns', color: 'text-amber-400', bg: 'bg-amber-500/15 border-amber-500/30', dot: 'bg-amber-400' },
  DECLINE: { label: 'Decline', color: 'text-red-400', bg: 'bg-red-500/15 border-red-500/30', dot: 'bg-red-400' },
};

const SAMPLE_DECK = `Company: NovaBiome
One-liner: NovaBiome is building a personalized gut microbiome optimization platform powered by AI.

Team:
- CEO: Dr. Sarah Chen, PhD Microbiology Stanford, 8 years at Genentech
- CTO: Marcus Webb, ex-Meta ML engineer, 2nd time founder (prev exit $40M)
- CMO: Lisa Park, ex-Hims & Hers VP Growth

Problem: 70% of Americans suffer from gut-related health issues. Current testing is expensive ($500+), slow (weeks for results), and generic.

Solution: At-home microbiome test kit + AI analysis + personalized probiotic subscription. Results in 48h. Price: $99 test + $79/mo subscription.

Market:
- TAM: $23B global probiotics market
- SAM: $8B US personalized nutrition market
- SOM: $400M reachable in 3 years

Traction:
- 12,000 paying subscribers (6 months post-launch)
- MRR: $948K (growing 22% MoM)
- NPS: 72
- Churn: 4.2%/mo

Business Model:
- Blended CAC: $85 (paid: $140, organic: $30)
- LTV: $620 (avg 9.5 month retention)
- Gross margin: 68%

Financials:
- Burn rate: $380K/month
- Runway: 14 months
- Previous raise: $3M seed (a16z Bio)

Ask: $12M Series A at $48M pre-money valuation
Use of funds: 60% growth/marketing, 25% R&D (new biomarkers), 15% ops`;

/* ── PDF Export ─────────────────────────────────────── */
async function exportToPDF(result) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const W = 210;
  const MARGIN = 16;
  const COL = W - MARGIN * 2;
  let y = 0;

  const color = {
    bg: [10, 15, 30],
    surface: [18, 25, 45],
    accent: [99, 102, 241],
    green: [34, 197, 94],
    amber: [245, 158, 11],
    red: [239, 68, 68],
    blue: [59, 130, 246],
    text: [226, 232, 240],
    muted: [100, 116, 139],
    border: [30, 41, 59],
  };

  const verdictColors = {
    PASS: color.green,
    WATCH: color.blue,
    PASS_WITH_CONCERNS: color.amber,
    DECLINE: color.red,
  };

  const scoreColor = (s) => s >= 8 ? color.green : s >= 6 ? color.blue : s >= 4 ? color.amber : color.red;

  // Full-page background
  doc.setFillColor(...color.bg);
  doc.rect(0, 0, W, 297, 'F');

  // ── HEADER ──
  doc.setFillColor(...color.accent);
  doc.rect(0, 0, W, 28, 'F');
  doc.setFillColor(80, 70, 200);
  doc.rect(0, 0, 8, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('VentureLens', MARGIN + 2, 11);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(200, 210, 255);
  doc.text('VC-Grade Pitch Deck Analysis', MARGIN + 2, 18);

  const dateStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  doc.setFontSize(7.5);
  doc.setTextColor(200, 210, 255);
  doc.text(dateStr, W - MARGIN, 11, { align: 'right' });

  y = 36;

  // ── COMPANY + VERDICT ──
  const vKey = result.overallVerdict;
  const vColor = verdictColors[vKey] || color.blue;
  const vLabel = { PASS: 'Strong Pass', WATCH: 'Watch List', PASS_WITH_CONCERNS: 'Pass w/ Concerns', DECLINE: 'Decline' }[vKey] || vKey;

  doc.setFillColor(...color.surface);
  doc.roundedRect(MARGIN, y, COL, 22, 3, 3, 'F');
  doc.setTextColor(...color.text);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  const company = result.companyName === 'DATA_MISSING' ? 'Unknown Company' : result.companyName;
  doc.text(company, MARGIN + 5, y + 8);

  if (result.oneLiner && result.oneLiner !== 'DATA_MISSING') {
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...color.muted);
    const lines = doc.splitTextToSize(result.oneLiner, COL - 70);
    doc.text(lines[0], MARGIN + 5, y + 15);
  }

  // Verdict badge
  doc.setFillColor(...vColor.map(c => Math.max(0, c - 150)));
  doc.roundedRect(W - MARGIN - 42, y + 5, 38, 12, 2, 2, 'F');
  doc.setFillColor(...vColor);
  doc.circle(W - MARGIN - 36, y + 11.5, 1.5, 'F');
  doc.setTextColor(...vColor);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text(vLabel, W - MARGIN - 32, y + 13);

  y += 28;

  // ── SCORECARD ──
  const sectionHeader = (title, iconChar) => {
    doc.setFillColor(...color.surface);
    doc.roundedRect(MARGIN, y, COL, 8, 2, 2, 'F');
    doc.setFillColor(...color.accent);
    doc.roundedRect(MARGIN, y, 3, 8, 1, 1, 'F');
    doc.setTextColor(...color.text);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text(title, MARGIN + 7, y + 5.5);
    y += 12;
  };

  sectionHeader('Investment Scorecard');

  const scoreEntries = Object.entries(result.scorecard || {});
  const ringW = COL / scoreEntries.length;

  scoreEntries.forEach(([key, val], i) => {
    const cx = MARGIN + ringW * i + ringW / 2;
    const cy = y + 12;
    const r = 9;
    const sc = val.score;
    const sc_color = scoreColor(sc);

    doc.setDrawColor(...color.border);
    doc.setLineWidth(2);
    doc.circle(cx, cy, r);

    doc.setDrawColor(...sc_color);
    doc.setLineWidth(2.5);
    const angle = (sc / 10) * 360;
    // Draw arc approximation as filled wedge trick — draw circle sectors
    const steps = Math.round(angle / 10);
    for (let s = 0; s < steps; s++) {
      const a1 = (-90 + s * 10) * Math.PI / 180;
      const a2 = (-90 + (s + 1) * 10) * Math.PI / 180;
      doc.line(
        cx + (r - 1) * Math.cos(a1), cy + (r - 1) * Math.sin(a1),
        cx + (r - 1) * Math.cos(a2), cy + (r - 1) * Math.sin(a2)
      );
    }

    doc.setTextColor(...sc_color);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text(String(sc), cx, cy + 3, { align: 'center' });

    const label = key === 'moat' ? 'Moat' : key.charAt(0).toUpperCase() + key.slice(1);
    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...color.muted);
    doc.text(label, cx, cy + r + 5, { align: 'center' });

    if (val.rationale) {
      doc.setFontSize(6);
      doc.setTextColor(...color.muted);
      const rLines = doc.splitTextToSize(val.rationale, ringW - 4);
      rLines.slice(0, 2).forEach((line, li) => {
        doc.text(line, cx, cy + r + 9 + li * 3.5, { align: 'center' });
      });
    }
  });

  y += 42;

  // Composite bar
  const avgScore = (scoreEntries.reduce((a, [, v]) => a + v.score, 0) / scoreEntries.length).toFixed(1);
  doc.setFillColor(...color.border);
  doc.roundedRect(MARGIN, y, COL - 30, 4, 2, 2, 'F');
  const barColor = avgScore >= 8 ? color.green : avgScore >= 6 ? color.blue : avgScore >= 4 ? color.amber : color.red;
  doc.setFillColor(...barColor);
  doc.roundedRect(MARGIN, y, (COL - 30) * (avgScore / 10), 4, 2, 2, 'F');
  doc.setTextColor(...color.text);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text(`Composite: ${avgScore}/10`, W - MARGIN, y + 3.5, { align: 'right' });
  y += 10;

  // TAM/SAM/SOM
  if (result.scorecard?.market) {
    const mkt = result.scorecard.market;
    ['TAM', 'SAM', 'SOM'].forEach((lbl, i) => {
      const val = mkt[lbl.toLowerCase()];
      const bx = MARGIN + i * (COL / 3) + (i > 0 ? 2 : 0);
      const bw = COL / 3 - 2;
      doc.setFillColor(...color.surface);
      doc.roundedRect(bx, y, bw, 10, 2, 2, 'F');
      doc.setTextColor(...color.muted);
      doc.setFontSize(6.5);
      doc.setFont('helvetica', 'bold');
      doc.text(lbl, bx + bw / 2, y + 4, { align: 'center' });
      if (val === 'DATA_MISSING') { doc.setTextColor(...color.amber); } else { doc.setTextColor(...color.text); }
      doc.setFontSize(7.5);
      doc.text(val === 'DATA_MISSING' ? '— Missing' : val, bx + bw / 2, y + 8.5, { align: 'center' });
    });
    y += 14;
  }

  y += 4;

  // ── ELEVATOR PITCH ──
  sectionHeader('Executive Summary — Elevator Pitch');
  if (result.elevatorPitch) {
    doc.setFillColor(...color.surface);
    doc.roundedRect(MARGIN, y - 4, COL, 30, 3, 3, 'F');
    const sentences = result.elevatorPitch.split('. ').filter(Boolean);
    const dotColors = [color.blue, [167, 139, 250], color.green];
    sentences.slice(0, 3).forEach((s, i) => {
      doc.setFillColor(...dotColors[i]);
      doc.circle(MARGIN + 7, y + 1 + i * 9, 2, 'F');
      doc.setTextColor(...color.text);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      const lines = doc.splitTextToSize(s.trim() + '.', COL - 18);
      doc.text(lines[0], MARGIN + 12, y + 2.5 + i * 9);
      if (lines[1]) doc.text(lines[1], MARGIN + 12, y + 6 + i * 9);
    });
    y += 32;
  }

  // ── RED FLAGS ──
  sectionHeader('Risk Analysis — Red Flags');
  const flags = [...(result.redFlags || [])].sort((a, b) => ({ high: 0, medium: 1, low: 2 }[a.severity] - { high: 0, medium: 1, low: 2 }[b.severity]));
  const flagColors = { high: color.red, medium: color.amber, low: color.blue };
  flags.forEach((f) => {
    const fc = flagColors[f.severity] || color.blue;
    const bh = 14;
    doc.setFillColor(...fc.map(c => Math.max(0, c - 160)));
    doc.roundedRect(MARGIN, y - 2, COL, bh, 2, 2, 'F');
    doc.setFillColor(...fc);
    doc.roundedRect(MARGIN, y - 2, 2.5, bh, 1, 1, 'F');
    doc.setTextColor(...fc);
    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'bold');
    doc.text(f.severity.toUpperCase(), MARGIN + 6, y + 3);
    doc.setTextColor(...color.text);
    doc.setFontSize(8);
    doc.text(f.flag, MARGIN + 20, y + 3);
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...color.muted);
    const dlines = doc.splitTextToSize(f.detail, COL - 10);
    doc.text(dlines[0], MARGIN + 6, y + 9);
    y += bh + 2;
  });

  y += 4;

  // ── FINANCIALS ──
  if (doc.internal.pageSize.height - y < 60) { doc.addPage(); doc.setFillColor(...color.bg); doc.rect(0, 0, W, 297, 'F'); y = 16; }

  sectionHeader('Financial Snapshot');
  const fin = result.financials || {};
  const metrics = [
    ['Burn Rate', fin.burnRate], ['Runway', fin.runway],
    ['MRR', fin.mrr], ['ARR', fin.arr],
    ['CAC', fin.cac], ['LTV', fin.ltv],
    ['LTV/CAC', fin.ltvCacRatio], ['Funding Ask', fin.fundingAsk],
    ['Pre-Money', fin.valuation],
  ];
  const cols3 = 3;
  const cellW = COL / cols3;
  const cellH = 14;
  metrics.forEach(([lbl, val], i) => {
    const col = i % cols3;
    const row = Math.floor(i / cols3);
    const bx = MARGIN + col * cellW + (col > 0 ? 1 : 0);
    const by = y + row * (cellH + 2) - 2;
    const missing = !val || val === 'DATA_MISSING';
    doc.setFillColor(...color.surface);
    doc.roundedRect(bx, by, cellW - 1, cellH, 2, 2, 'F');
    doc.setTextColor(...color.muted);
    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'bold');
    doc.text(lbl.toUpperCase(), bx + 5, by + 5);
    if (missing) { doc.setTextColor(...color.amber); } else { doc.setTextColor(...color.text); }
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.text(missing ? '— Missing' : val, bx + 5, by + 11);
  });
  y += Math.ceil(metrics.length / cols3) * (cellH + 2) + 6;

  // ── DD QUESTIONS ──
  if (doc.internal.pageSize.height - y < 60) { doc.addPage(); doc.setFillColor(...color.bg); doc.rect(0, 0, W, 297, 'F'); y = 16; }

  sectionHeader('Due Diligence Questions');
  (result.ddQuestions || []).forEach((q, i) => {
    const qh = 14;
    doc.setFillColor(...color.surface);
    doc.roundedRect(MARGIN, y - 2, COL, qh, 2, 2, 'F');
    doc.setFillColor(167, 139, 250);
    doc.circle(MARGIN + 7, y + 5, 4, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(7);
    doc.setFont('helvetica', 'bold');
    doc.text(String(i + 1), MARGIN + 7, y + 7, { align: 'center' });
    doc.setTextColor(...color.text);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    const qlines = doc.splitTextToSize(q, COL - 18);
    doc.text(qlines[0], MARGIN + 14, y + 4);
    if (qlines[1]) doc.text(qlines[1], MARGIN + 14, y + 9);
    y += qh + 2;
  });

  // ── FOOTER ──
  const totalPages = doc.internal.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFillColor(...color.surface);
    doc.rect(0, 285, W, 12, 'F');
    doc.setTextColor(...color.muted);
    doc.setFontSize(7);
    doc.text('VentureLens — Powered by Nido & Claude AI', MARGIN, 291);
    doc.text(`Page ${p} of ${totalPages}`, W - MARGIN, 291, { align: 'right' });
  }

  doc.save(`VentureLens_${company.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.pdf`);
}

/* ── PDF Text Extractor ─────────────────────────────── */
async function extractTextFromPDF(file) {
  const pdfjsLib = await import('pdfjs-dist');
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
  let text = '';
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    text += content.items.map(item => item.str).join(' ') + '\n';
  }
  return text;
}

/* ── Main Component ─────────────────────────────────── */
export default function VentureLens() {
  const [dark, setDark] = useState(true);
  const [deckText, setDeckText] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('scorecard');
  const [dragOver, setDragOver] = useState(false);
  const [pdfFile, setPdfFile] = useState(null);
  const [extracting, setExtracting] = useState(false);
  const fileInputRef = useRef(null);

  const handleFile = useCallback(async (file) => {
    if (!file || file.type !== 'application/pdf') {
      setError('Please upload a valid PDF file.');
      return;
    }
    setPdfFile(file);
    setExtracting(true);
    setError('');
    try {
      const text = await extractTextFromPDF(file);
      setDeckText(text);
    } catch (e) {
      setError('Could not extract text from PDF. Try pasting the content manually.');
    } finally {
      setExtracting(false);
    }
  }, []);

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const analyze = useCallback(async (text = deckText) => {
    if (!text.trim()) { setError('Please add pitch deck content first.'); return; }
    setError('');
    setLoading(true);
    setResult(null);
    try {
      const data = await analyzeWithClaude(text);
      setResult(data);
      setActiveTab('scorecard');
    } catch (e) {
      setError(e.message || 'Analysis failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [deckText]);

  const handleExport = async () => {
    setExporting(true);
    try {
      await exportToPDF(result);
    } catch (e) {
      setError('PDF export failed: ' + e.message);
    } finally {
      setExporting(false);
    }
  };

  const loadSample = () => { setDeckText(SAMPLE_DECK); setPdfFile(null); };
  const reset = () => { setResult(null); setDeckText(''); setError(''); setPdfFile(null); };

  const bg = dark ? 'bg-slate-950' : 'bg-slate-50';
  const surface = dark ? 'bg-slate-900' : 'bg-white';
  const border = dark ? 'border-slate-800' : 'border-slate-200';
  const text = dark ? 'text-slate-100' : 'text-slate-900';
  const muted = dark ? 'text-slate-400' : 'text-slate-500';
  const inputBg = dark
    ? 'bg-slate-800 border-slate-700 text-slate-100 placeholder-slate-500'
    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400';

  const TABS = [
    { id: 'scorecard', label: 'Scorecard', icon: BarChart3 },
    { id: 'summary', label: 'Executive Summary', icon: MessageSquare },
    { id: 'risks', label: 'Red Flags', icon: AlertTriangle },
    { id: 'financials', label: 'Financials', icon: DollarSign },
    { id: 'dd', label: 'DD Questions', icon: Target },
  ];

  return (
    <div className={`min-h-screen ${bg} transition-colors duration-300`}>
      {/* Header */}
      <header className={`sticky top-0 z-40 ${surface} border-b ${border} backdrop-blur-sm`}>
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center">
              <Zap size={14} className="text-white" />
            </div>
            <span className={`font-semibold text-base tracking-tight ${text}`}>VentureLens</span>
            <span className={`text-xs px-2 py-0.5 rounded-full border ${dark ? 'border-slate-700 text-slate-400 bg-slate-800' : 'border-slate-200 text-slate-500 bg-slate-100'}`}>
              Beta
            </span>
          </div>
          <div className="flex items-center gap-3">
            {result && (
              <button
                onClick={reset}
                className={`flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-lg transition-colors
                  ${dark ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100'}`}
              >
                <RotateCcw size={13} /> New Analysis
              </button>
            )}
            <button
              onClick={() => setDark(d => !d)}
              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors
                ${dark ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
            >
              {dark ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-10">
        {!result ? (
          /* ── INPUT SCREEN ── */
          <div className="flex flex-col items-center animate-fade-in">
            {/* Hero */}
            <div className="text-center mb-8 max-w-lg">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium mb-4
                bg-blue-500/10 border-blue-500/30 text-blue-400">
                <Zap size={11} /> VC-grade analysis in seconds
              </div>
              <h1 className={`text-3xl font-bold tracking-tight mb-2 ${text}`}>Analyze Any Pitch Deck</h1>
              <p className={`text-sm leading-relaxed ${muted}`}>
                Upload a PDF or paste the deck content. Get a complete scorecard, risk analysis, financial snapshot, and due diligence questions.
              </p>
            </div>

            {/* Card — centered, max-w-xl */}
            <div className={`w-full max-w-xl rounded-2xl border shadow-xl ${surface} ${border} overflow-hidden`}>

              {/* PDF Drop Zone */}
              <div
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={onDrop}
                onClick={() => !pdfFile && fileInputRef.current?.click()}
                className={`relative flex flex-col items-center justify-center gap-3 p-8 border-b cursor-pointer transition-all
                  ${border}
                  ${dragOver
                    ? 'bg-blue-500/10 border-blue-500/40'
                    : pdfFile
                      ? dark ? 'bg-emerald-500/5' : 'bg-emerald-50'
                      : dark ? 'hover:bg-slate-800/60' : 'hover:bg-slate-50'}`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf"
                  className="hidden"
                  onChange={(e) => e.target.files[0] && handleFile(e.target.files[0])}
                />

                {extracting ? (
                  <>
                    <Loader2 size={28} className="text-blue-400 animate-spin" />
                    <p className={`text-sm font-medium ${muted}`}>Extracting text from PDF…</p>
                  </>
                ) : pdfFile ? (
                  <>
                    <div className="w-12 h-12 rounded-xl bg-emerald-500/15 flex items-center justify-center">
                      <FileText size={22} className="text-emerald-400" />
                    </div>
                    <div className="text-center">
                      <p className={`text-sm font-semibold ${text}`}>{pdfFile.name}</p>
                      <p className={`text-xs mt-0.5 ${muted}`}>{(pdfFile.size / 1024).toFixed(0)} KB · Text extracted</p>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); setPdfFile(null); setDeckText(''); }}
                      className={`absolute top-3 right-3 w-6 h-6 rounded-full flex items-center justify-center transition-colors
                        ${dark ? 'bg-slate-700 text-slate-400 hover:bg-slate-600' : 'bg-slate-200 text-slate-500 hover:bg-slate-300'}`}
                    >
                      <X size={12} />
                    </button>
                  </>
                ) : (
                  <>
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center border-2 border-dashed transition-colors
                      ${dragOver ? 'border-blue-400 bg-blue-500/10' : dark ? 'border-slate-600 bg-slate-800/60' : 'border-slate-300 bg-slate-50'}`}>
                      <Upload size={20} className={dragOver ? 'text-blue-400' : muted} />
                    </div>
                    <div className="text-center">
                      <p className={`text-sm font-semibold ${text}`}>Drop your PDF here</p>
                      <p className={`text-xs mt-0.5 ${muted}`}>or click to browse · PDF files only</p>
                    </div>
                  </>
                )}
              </div>

              {/* Divider */}
              <div className={`flex items-center gap-3 px-6 py-3 border-b ${border}`}>
                <div className={`flex-1 h-px ${dark ? 'bg-slate-700' : 'bg-slate-200'}`} />
                <span className={`text-xs font-medium ${muted}`}>or paste text</span>
                <div className={`flex-1 h-px ${dark ? 'bg-slate-700' : 'bg-slate-200'}`} />
              </div>

              {/* Text area */}
              <div className="p-6">
                <div className="flex items-center justify-between mb-3">
                  <span className={`text-xs font-medium ${muted}`}>Deck content</span>
                  <button onClick={loadSample} className="text-xs text-blue-500 hover:text-blue-400 font-medium transition-colors">
                    Load sample →
                  </button>
                </div>
                <textarea
                  value={deckText}
                  onChange={e => setDeckText(e.target.value)}
                  placeholder="Paste team bios, market size, traction metrics, financials, funding ask…"
                  rows={8}
                  className={`w-full rounded-xl px-4 py-3 text-sm border outline-none focus:ring-2 focus:ring-blue-500/40 resize-none leading-relaxed ${inputBg}`}
                />
                <div className="flex items-center justify-between mt-2">
                  <span className={`text-xs ${muted}`}>{deckText.length} chars</span>
                  <span className={`text-xs ${muted}`}>~{Math.ceil(deckText.split(' ').filter(Boolean).length / 4)} tokens</span>
                </div>
              </div>

              {/* Error */}
              {error && (
                <div className="mx-6 mb-4 rounded-lg px-4 py-3 bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
                  {error}
                </div>
              )}

              {/* CTA */}
              <div className="px-6 pb-6">
                <button
                  onClick={() => analyze()}
                  disabled={loading || !deckText.trim()}
                  className="w-full h-12 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-lg shadow-blue-500/20"
                >
                  {loading
                    ? <><Loader2 size={16} className="animate-spin" /> Analyzing deck…</>
                    : <><Zap size={15} /> Run VentureLens Analysis</>
                  }
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* ── RESULTS SCREEN ── */
          <div className="animate-fade-in">
            {/* Company Header + Verdict */}
            <div className={`rounded-2xl border p-6 mb-6 ${surface} ${border}`}>
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <h2 className={`text-2xl font-bold tracking-tight ${text}`}>
                    {result.companyName === 'DATA_MISSING' ? 'Unknown Company' : result.companyName}
                  </h2>
                  {result.oneLiner && result.oneLiner !== 'DATA_MISSING' && (
                    <p className={`mt-1 text-sm leading-relaxed max-w-xl ${muted}`}>{result.oneLiner}</p>
                  )}
                </div>
                {result.overallVerdict && VERDICTS[result.overallVerdict] && (
                  <div className="flex-shrink-0 flex flex-col items-end gap-1">
                    <div className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-semibold ${VERDICTS[result.overallVerdict].bg} ${VERDICTS[result.overallVerdict].color}`}>
                      <div className={`w-2 h-2 rounded-full ${VERDICTS[result.overallVerdict].dot}`} />
                      {VERDICTS[result.overallVerdict].label}
                    </div>
                    {result.verdictRationale && (
                      <p className={`text-xs max-w-52 text-right leading-relaxed ${muted}`}>{result.verdictRationale}</p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Tabs */}
            <div className={`flex gap-1 p-1 rounded-xl border mb-6 overflow-x-auto ${dark ? 'bg-slate-900 border-slate-800' : 'bg-slate-100 border-slate-200'}`}>
              {TABS.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => setActiveTab(id)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all flex-1 justify-center
                    ${activeTab === id
                      ? dark ? 'bg-slate-700 text-slate-100 shadow-sm' : 'bg-white text-slate-800 shadow-sm'
                      : dark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  <Icon size={13} />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="animate-fade-in" key={activeTab}>

              {/* SCORECARD */}
              {activeTab === 'scorecard' && result.scorecard && (
                <div className={`rounded-2xl border p-6 ${surface} ${border}`}>
                  <h3 className={`text-base font-semibold mb-1 ${text}`}>Investment Scorecard</h3>
                  <p className={`text-xs mb-6 ${muted}`}>Hover over each score to see the rationale.</p>
                  <div className="flex flex-wrap justify-around gap-6">
                    {Object.entries(result.scorecard).map(([key, val]) => (
                      <ScoreRing key={key} score={val.score}
                        label={key === 'moat' ? 'Moat' : key.charAt(0).toUpperCase() + key.slice(1)}
                        rationale={val.rationale} dark={dark} />
                    ))}
                  </div>
                  {result.scorecard.market && (
                    <div className={`mt-6 pt-6 border-t ${border} grid grid-cols-3 gap-3`}>
                      {[['TAM', result.scorecard.market.tam], ['SAM', result.scorecard.market.sam], ['SOM', result.scorecard.market.som]].map(([lbl, val]) => (
                        <div key={lbl} className={`rounded-lg p-3 text-center border ${dark ? 'bg-slate-800/50 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                          <div className={`text-xs font-bold tracking-widest mb-1 ${muted}`}>{lbl}</div>
                          <div className={`text-sm font-semibold ${val === 'DATA_MISSING' ? 'text-amber-500 text-xs' : text}`}>
                            {val === 'DATA_MISSING' ? '— Missing' : val}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {(() => {
                    const scores = Object.values(result.scorecard).map(v => v.score);
                    const avg = (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1);
                    const pct = (avg / 10) * 100;
                    const clr = avg >= 8 ? 'from-emerald-500 to-emerald-400' : avg >= 6 ? 'from-blue-500 to-blue-400' : avg >= 4 ? 'from-amber-500 to-amber-400' : 'from-red-500 to-red-400';
                    return (
                      <div className={`mt-6 pt-6 border-t ${border}`}>
                        <div className="flex justify-between mb-2">
                          <span className={`text-xs font-medium ${muted}`}>Composite Score</span>
                          <span className={`text-xs font-bold ${text}`}>{avg} / 10</span>
                        </div>
                        <div className={`h-2 rounded-full overflow-hidden ${dark ? 'bg-slate-800' : 'bg-slate-100'}`}>
                          <div className={`h-full rounded-full bg-gradient-to-r ${clr} transition-all duration-1000`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* EXECUTIVE SUMMARY */}
              {activeTab === 'summary' && (
                <div className={`rounded-2xl border p-6 ${surface} ${border}`}>
                  <div className="flex items-center gap-2 mb-5">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500/20 to-violet-500/20 flex items-center justify-center">
                      <MessageSquare size={15} className="text-blue-400" />
                    </div>
                    <div>
                      <h3 className={`text-base font-semibold ${text}`}>Elevator Pitch</h3>
                      <p className={`text-xs ${muted}`}>30-second partner summary</p>
                    </div>
                  </div>
                  {result.elevatorPitch ? (
                    <div className={`rounded-xl border p-5 leading-relaxed ${dark ? 'bg-slate-800/60 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'}`}>
                      {result.elevatorPitch.split('. ').filter(Boolean).map((sentence, i) => (
                        <div key={i} className="flex gap-3 mb-3 last:mb-0">
                          <span className={`flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold mt-0.5
                            ${i === 0 ? 'bg-blue-500/20 text-blue-400' : i === 1 ? 'bg-violet-500/20 text-violet-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
                            {i + 1}
                          </span>
                          <p className="flex-1 text-sm">{sentence.trim()}{!sentence.trim().endsWith('.') ? '.' : ''}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-amber-500 text-sm">DATA_MISSING — insufficient information</p>
                  )}
                </div>
              )}

              {/* RED FLAGS */}
              {activeTab === 'risks' && (
                <div className={`rounded-2xl border p-6 ${surface} ${border}`}>
                  <div className="flex items-center gap-2 mb-5">
                    <div className="w-8 h-8 rounded-lg bg-red-500/15 flex items-center justify-center">
                      <AlertTriangle size={15} className="text-red-400" />
                    </div>
                    <div>
                      <h3 className={`text-base font-semibold ${text}`}>Risk Analysis</h3>
                      <p className={`text-xs ${muted}`}>{result.redFlags?.length || 0} risk factors identified</p>
                    </div>
                  </div>
                  <div className="flex flex-col gap-3">
                    {result.redFlags?.length > 0
                      ? [...result.redFlags].sort((a, b) => ({ high: 0, medium: 1, low: 2 }[a.severity] - { high: 0, medium: 1, low: 2 }[b.severity])).map((flag, i) => <RedFlagItem key={i} {...flag} dark={dark} />)
                      : <p className={`text-sm ${muted}`}>No significant red flags detected.</p>}
                  </div>
                </div>
              )}

              {/* FINANCIALS */}
              {activeTab === 'financials' && result.financials && (
                <div className={`rounded-2xl border p-6 ${surface} ${border}`}>
                  <div className="flex items-center gap-2 mb-5">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/15 flex items-center justify-center">
                      <BarChart3 size={15} className="text-emerald-400" />
                    </div>
                    <div>
                      <h3 className={`text-base font-semibold ${text}`}>Financial Snapshot</h3>
                      <p className={`text-xs ${muted}`}>Key metrics extracted from the deck</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <MetricCard label="Burn Rate" value={result.financials.burnRate} icon={TrendingUp} dark={dark} />
                    <MetricCard label="Runway" value={result.financials.runway} icon={Clock} dark={dark} />
                    <MetricCard label="MRR" value={result.financials.mrr} icon={DollarSign} dark={dark} />
                    <MetricCard label="ARR" value={result.financials.arr} icon={DollarSign} dark={dark} />
                    <MetricCard label="CAC" value={result.financials.cac} icon={Users} dark={dark} />
                    <MetricCard label="LTV" value={result.financials.ltv} icon={Target} dark={dark} />
                    <MetricCard label="LTV/CAC" value={result.financials.ltvCacRatio} icon={BarChart3} dark={dark}
                      accent={result.financials.ltvCacRatio && result.financials.ltvCacRatio !== 'DATA_MISSING'
                        ? parseFloat(result.financials.ltvCacRatio) >= 3 ? 'text-emerald-400' : 'text-amber-400' : ''} />
                    <MetricCard label="Funding Ask" value={result.financials.fundingAsk} icon={DollarSign} dark={dark} />
                    <MetricCard label="Pre-Money Val." value={result.financials.valuation} icon={CheckCircle2} dark={dark} />
                  </div>
                </div>
              )}

              {/* DD QUESTIONS */}
              {activeTab === 'dd' && (
                <div className={`rounded-2xl border p-6 ${surface} ${border}`}>
                  <div className="flex items-center gap-2 mb-5">
                    <div className="w-8 h-8 rounded-lg bg-violet-500/15 flex items-center justify-center">
                      <Target size={15} className="text-violet-400" />
                    </div>
                    <div>
                      <h3 className={`text-base font-semibold ${text}`}>Due Diligence Questions</h3>
                      <p className={`text-xs ${muted}`}>Ask these in your first call with the founder</p>
                    </div>
                  </div>
                  <div className="flex flex-col gap-3">
                    {result.ddQuestions?.map((q, i) => (
                      <div key={i} className={`rounded-xl p-4 border flex gap-3 ${dark ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                        <div className="flex-shrink-0 w-6 h-6 rounded-full bg-violet-500/20 flex items-center justify-center text-xs font-bold text-violet-400 mt-0.5">
                          {i + 1}
                        </div>
                        <p className={`text-sm leading-relaxed ${dark ? 'text-slate-200' : 'text-slate-700'}`}>{q}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* ── DOWNLOAD PDF BUTTON ── */}
            <div className={`mt-6 rounded-2xl border p-5 flex flex-col sm:flex-row items-center justify-between gap-4 ${surface} ${border}`}>
              <div>
                <p className={`text-sm font-semibold ${text}`}>Export Full Analysis</p>
                <p className={`text-xs ${muted}`}>Download a complete PDF report with all sections — scorecard, risks, financials & DD questions.</p>
              </div>
              <button
                onClick={handleExport}
                disabled={exporting}
                className="flex-shrink-0 flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/20"
              >
                {exporting
                  ? <><Loader2 size={15} className="animate-spin" /> Generating…</>
                  : <><Download size={15} /> Download PDF Report</>
                }
              </button>
            </div>

            {error && (
              <div className="mt-4 rounded-lg px-4 py-3 bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
                {error}
              </div>
            )}

            <div className="flex justify-center mt-4">
              <button onClick={reset} className={`flex items-center gap-2 text-sm px-4 py-2 rounded-lg transition-colors ${dark ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100'}`}>
                <ArrowRight size={13} className="rotate-180" /> Analyze another deck
              </button>
            </div>
          </div>
        )}
      </main>

      <footer className={`mt-12 border-t ${border} py-5`}>
        <div className={`max-w-5xl mx-auto px-4 flex items-center justify-between text-xs ${muted}`}>
          <span>VentureLens — VC-grade analysis powered by Claude</span>
          <span>Powered by Nido</span>
        </div>
      </footer>
    </div>
  );
}
