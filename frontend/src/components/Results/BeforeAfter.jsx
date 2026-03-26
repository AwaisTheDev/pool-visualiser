import { useState } from 'react';

export default function BeforeAfter({ beforeUrl, afterUrl, selectedStyle, onTryDifferentStyle, onRequestQuote, embedConfig }) {
  const [feedback, setFeedback] = useState(null);
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    if (!beforeUrl || !afterUrl) return;
    setDownloading(true);
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const beforeImg = new Image();
      const afterImg = new Image();
      beforeImg.crossOrigin = 'anonymous';
      afterImg.crossOrigin = 'anonymous';
      await new Promise((resolve, reject) => {
        beforeImg.onload = () => {
          afterImg.onload = resolve;
          afterImg.onerror = reject;
        };
        beforeImg.src = beforeUrl;
        afterImg.src = afterUrl;
      });
      const w = Math.max(beforeImg.width, afterImg.width) * 2 + 24;
      const h = Math.max(beforeImg.height, afterImg.height) + 80;
      canvas.width = w;
      canvas.height = h;
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#333';
      ctx.font = '14px sans-serif';
      ctx.fillText('Before', 10, 20);
      ctx.drawImage(beforeImg, 0, 30, beforeImg.width, beforeImg.height);
      ctx.fillText('After', beforeImg.width + 24 + 10, 20);
      ctx.drawImage(afterImg, beforeImg.width + 24, 30, afterImg.width, afterImg.height);
      if (embedConfig?.companyName) {
        ctx.font = '12px sans-serif';
        ctx.fillStyle = '#666';
        ctx.fillText(embedConfig.companyName, 10, h - 10);
      }
      const link = document.createElement('a');
      link.download = 'pool-visualiser-before-after.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    } finally {
      setDownloading(false);
    }
  };

  const handleShare = async () => {
    if (!afterUrl) return;
    try {
      const res = await fetch(afterUrl);
      const blob = await res.blob();
      const file = new File([blob], 'pool-preview.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: 'Pool renovation preview',
          files: [file],
        });
      }
    } catch (_) {}
  };

  return (
    <div className="space-y-5 mb-8 rounded-2xl border border-slate-200 bg-white p-5 md:p-6 shadow-sm">
      <h2 className="text-lg md:text-xl font-semibold">Your renovation preview</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 p-3 bg-slate-50/60">
          <p className="text-sm text-slate-600 mb-1">Before</p>
          <img src={beforeUrl} alt="Before" className="w-full rounded-lg border border-slate-200 bg-white object-contain max-h-72" />
        </div>
        <div className="rounded-xl border border-slate-200 p-3 bg-slate-50/60">
          <p className="text-sm text-slate-600 mb-1">After — {selectedStyle}</p>
          <img src={afterUrl} alt="After" className="w-full rounded-lg border border-slate-200 bg-white object-contain max-h-72" />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setFeedback('up')} className={`px-3 py-2 rounded-xl border ${feedback === 'up' ? 'bg-green-100 border-green-300' : 'border-slate-300 bg-white'}`} aria-label="Thumbs up">
          👍
        </button>
        <button type="button" onClick={() => setFeedback('down')} className={`px-3 py-2 rounded-xl border ${feedback === 'down' ? 'bg-red-100 border-red-300' : 'border-slate-300 bg-white'}`} aria-label="Thumbs down">
          👎
        </button>
        <button type="button" onClick={onTryDifferentStyle} className="px-3 py-2 rounded-xl border border-slate-300 bg-white">
          Try another finish
        </button>
        <button type="button" onClick={handleDownload} disabled={downloading} className="px-3 py-2 rounded-xl bg-slate-100 border border-slate-200 disabled:opacity-50">
          {downloading ? 'Preparing…' : 'Download preview'}
        </button>
        <button type="button" onClick={handleShare} className="px-3 py-2 rounded-xl bg-slate-100 border border-slate-200">
          Share
        </button>
      </div>
    </div>
  );
}
