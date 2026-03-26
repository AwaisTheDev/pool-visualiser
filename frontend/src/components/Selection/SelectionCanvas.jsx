import { useState, useRef, useCallback, useEffect } from 'react';
import { Stage, Layer, Image as KonvaImage, Line, Circle } from 'react-konva';
import { getMask } from '../../api/visualiser';
import { getUserMessage } from '../../utils/errorMessages';
import ErrorDisplay, { formatErrorDetail } from '../ErrorDisplay';

const BRUSH_SIZES = [12, 24, 40];

export default function SelectionCanvas({ imageUrl, uploadFile, onDone, onBack }) {
  const [lassoPoints, setLassoPoints] = useState([]);
  const [isClosed, setIsClosed] = useState(false);
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [loading, setLoading] = useState(false);
  const [autoLoading, setAutoLoading] = useState(false);
  const [error, setError] = useState(null);
  const [errorDetail, setErrorDetail] = useState(null);
  const stageRef = useRef(null);
  const img = useRef(null);

  // Auto-detect + refine flow
  const [refineMode, setRefineMode] = useState(false);
  const [maskCanvas, setMaskCanvas] = useState(null);
  const maskCanvasRef = useRef(null);
  const [overlayImage, setOverlayImage] = useState(null);
  const [brushSizeIndex, setBrushSizeIndex] = useState(1);
  const [brushAdd, setBrushAdd] = useState(true);
  const isDrawingRef = useRef(false);
  const autoDetectRunRef = useRef(false);
  const autoDetectTokenRef = useRef(0);

  const debugLog = useCallback((runId, hypothesisId, location, message, data = {}) => {
    // #region agent log
    fetch('http://127.0.0.1:7838/ingest/0b0cacf6-d82c-4eb5-aed1-591b9455ebb8', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': '6f95d9' },
      body: JSON.stringify({
        sessionId: '6f95d9',
        runId,
        hypothesisId,
        location,
        message,
        data,
        timestamp: Date.now(),
      }),
    }).catch(() => {});
    // #endregion
  }, []);

  useEffect(() => {
    maskCanvasRef.current = maskCanvas;
  }, [maskCanvas]);

  const startBrushFromBlank = useCallback(() => {
    const w = imageSize.width;
    const h = imageSize.height;
    if (!w || !h) return;
    const can = document.createElement('canvas');
    can.width = w;
    can.height = h;
    const ctx = can.getContext('2d');
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, w, h);
    setMaskCanvas(can);
    maskCanvasRef.current = can;
    setOverlayImage(null);
    setBrushAdd(true);
    setRefineMode(true);
    setError(null);
    setErrorDetail(null);
    debugLog('pre-fix', 'H2', 'SelectionCanvas:startBrushFromBlank', 'Created blank mask canvas', {
      width: w,
      height: h,
    });
    return can;
  }, [imageSize.width, imageSize.height, debugLog]);

  useEffect(() => {
    const i = new window.Image();
    i.crossOrigin = 'anonymous';
    i.src = imageUrl;
    i.onload = () => {
      img.current = i;
      setImageSize({ width: i.width, height: i.height });
    };
  }, [imageUrl]);

  const scale = Math.min(400 / (imageSize.width || 1), 400 / (imageSize.height || 1), 1);
  const stageW = (imageSize.width || 0) * scale;
  const stageH = (imageSize.height || 0) * scale;

  const updateOverlayFromMask = useCallback((maskCan) => {
    if (!maskCan || !imageSize.width || !imageSize.height) return;
    const w = imageSize.width;
    const h = imageSize.height;
    const overlay = document.createElement('canvas');
    overlay.width = w;
    overlay.height = h;
    const ctx = overlay.getContext('2d');
    ctx.fillStyle = 'rgba(59, 130, 246, 0.45)';
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(maskCan, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    const dataUrl = overlay.toDataURL('image/png');
    const im = new window.Image();
    im.onload = () => setOverlayImage(im);
    im.src = dataUrl;
  }, [imageSize.width, imageSize.height]);

  const runAutoDetect = useCallback(async () => {
    const token = autoDetectTokenRef.current + 1;
    autoDetectTokenRef.current = token;
    setError(null);
    setErrorDetail(null);
    setAutoLoading(true);
    try {
      const maskBlob = await getMask(uploadFile, { type: 'auto' });
      if (autoDetectTokenRef.current !== token) return;
      const w = imageSize.width;
      const h = imageSize.height;
      if (!w || !h) {
        onDone(maskBlob, { type: 'auto' });
        setAutoLoading(false);
        return;
      }
      const maskImg = new window.Image();
      const blobUrl = URL.createObjectURL(maskBlob);
      maskImg.onload = () => {
        if (autoDetectTokenRef.current !== token) {
          URL.revokeObjectURL(blobUrl);
          return;
        }
        URL.revokeObjectURL(blobUrl);
        const can = document.createElement('canvas');
        can.width = w;
        can.height = h;
        const ctx = can.getContext('2d');
        ctx.drawImage(maskImg, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const d = imageData.data;
        let whitePixels = 0;
        for (let i = 0; i < d.length; i += 4) {
          const g = (d[i] + d[i + 1] + d[i + 2]) / 3;
          const v = g > 128 ? 255 : 0;
          d[i] = d[i + 1] = d[i + 2] = v;
          d[i + 3] = 255;
          if (v === 255) whitePixels++;
        }
        ctx.putImageData(imageData, 0, 0);
        const coverage = (w && h) ? whitePixels / (w * h) : 0;
        // Backend integrity expects 5%..60%. If auto is obviously unusable, nudge to brush mode.
        if (coverage < 0.02 || coverage > 0.8) {
          setError('Auto-detection didn’t find the deck clearly. Use the brush to paint the deck area.');
          setErrorDetail(null);
          startBrushFromBlank();
          return;
        }
        setMaskCanvas(can);
        updateOverlayFromMask(can);
        setRefineMode(true);
      };
      maskImg.src = blobUrl;
    } catch (err) {
      if (autoDetectTokenRef.current !== token) return;
      setError(getUserMessage(err.message) || err.message);
      setErrorDetail(formatErrorDetail(err));
    } finally {
      if (autoDetectTokenRef.current === token) {
        setAutoLoading(false);
      }
    }
  }, [uploadFile, imageSize.width, imageSize.height, onDone, updateOverlayFromMask, startBrushFromBlank]);

  // Run pool detection automatically when image is loaded (once)
  useEffect(() => {
    if (!uploadFile || !imageSize.width || !imageSize.height || autoDetectRunRef.current) return;
    autoDetectRunRef.current = true;
    runAutoDetect();
  }, [uploadFile, imageSize.width, imageSize.height, runAutoDetect]);

  const getImageCoords = useCallback(
    (e) => {
      const stage = e.target.getStage();
      const pos = stage.getPointerPosition();
      if (!pos) return null;
      return {
        x: (pos.x - stage.x()) / scale,
        y: (pos.y - stage.y()) / scale,
      };
    },
    [scale]
  );

  useEffect(() => {
    if (maskCanvas) updateOverlayFromMask(maskCanvas);
  }, [maskCanvas, updateOverlayFromMask]);

  const drawOnMask = useCallback((x, y, add) => {
    const can = maskCanvasRef.current;
    if (!can || !imageSize.width || !imageSize.height) return;
    const ctx = can.getContext('2d');
    const r = BRUSH_SIZES[brushSizeIndex] ?? 24;
    ctx.fillStyle = add ? 'white' : 'black';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    updateOverlayFromMask(can);
    debugLog('pre-fix', 'H4', 'SelectionCanvas:drawOnMask', 'Applied brush stroke', {
      x: Math.round(x),
      y: Math.round(y),
      add,
      radius: r,
      hasCanvas: !!can,
      refineMode,
    });
  }, [imageSize.width, imageSize.height, brushSizeIndex, updateOverlayFromMask, debugLog, refineMode]);

  const ensureBrushMaskCanvas = useCallback(() => {
    if (maskCanvasRef.current) return maskCanvasRef.current;
    return startBrushFromBlank() || null;
  }, [startBrushFromBlank]);

  const handleRefinePointerDown = useCallback(
    (e) => {
      e.evt.preventDefault();
      const coords = getImageCoords(e);
      debugLog('pre-fix', 'H1', 'SelectionCanvas:handleRefinePointerDown', 'Pointer down received', {
        hasCoords: !!coords,
        refineMode,
        autoLoading,
        loading,
      });
      if (!coords) return;
      if (autoLoading) {
        autoDetectTokenRef.current += 1;
        setAutoLoading(false);
        debugLog('post-fix', 'H5', 'SelectionCanvas:handleRefinePointerDown', 'Cancelled pending auto-detect due to manual paint', {});
      }
      // Allow paint-by-drag even before refineMode is entered.
      if (!refineMode) {
        ensureBrushMaskCanvas();
        setRefineMode(true);
      }
      isDrawingRef.current = true;
      drawOnMask(coords.x, coords.y, brushAdd);
    },
    [getImageCoords, brushAdd, drawOnMask, refineMode, ensureBrushMaskCanvas, autoLoading, loading, debugLog]
  );

  const handleRefinePointerMove = useCallback(
    (e) => {
      const drawing = isDrawingRef.current;
      if (!drawing) {
        debugLog('pre-fix', 'H3', 'SelectionCanvas:handleRefinePointerMove', 'Pointer move ignored', {
          reason: 'isDrawingRef_false',
          refineMode,
        });
      }
      if (!isDrawingRef.current) return;
      const coords = getImageCoords(e);
      debugLog('pre-fix', 'H1', 'SelectionCanvas:handleRefinePointerMove', 'Pointer move while drawing', {
        hasCoords: !!coords,
        refineMode,
      });
      if (!coords) return;
      drawOnMask(coords.x, coords.y, brushAdd);
    },
    [getImageCoords, brushAdd, drawOnMask, debugLog, refineMode]
  );

  const handleRefinePointerUp = useCallback(() => {
    isDrawingRef.current = false;
    debugLog('pre-fix', 'H3', 'SelectionCanvas:handleRefinePointerUp', 'Pointer up; stop drawing', {
      refineMode,
    });
  }, [debugLog, refineMode]);

  const handleConfirmRefined = async () => {
    if (!maskCanvas) return;
    setError(null);
    setErrorDetail(null);
    setLoading(true);
    try {
      const maskBase64 = maskCanvas.toDataURL('image/png').split(',')[1];
      const maskBlob = await getMask(uploadFile, { type: 'mask', maskBase64 });
      onDone(maskBlob, { type: 'mask', maskBase64 });
    } catch (err) {
      setError(getUserMessage(err.message) || err.message);
      setErrorDetail(formatErrorDetail(err));
    } finally {
      setLoading(false);
    }
  };

  const exitRefineMode = () => {
    setRefineMode(false);
    setMaskCanvas(null);
    setOverlayImage(null);
    setError(null);
    setErrorDetail(null);
    autoDetectRunRef.current = false;
  };

  const handleStageClick = useCallback(
    (e) => {
      if (refineMode) return;
      e.evt.preventDefault();
      if (autoLoading || loading) return;
      if (isClosed) return;
      const coords = getImageCoords(e);
      if (!coords) return;

      setLassoPoints((prev) => {
        const next = [...prev, coords];
        if (next.length >= 3) {
          const first = next[0];
          const dx = coords.x - first.x;
          const dy = coords.y - first.y;
          if (Math.hypot(dx, dy) < 20) {
            setIsClosed(true);
          }
        }
        return next;
      });
    },
    [getImageCoords, isClosed, autoLoading, loading, refineMode]
  );

  const handleStageDblClick = useCallback(() => {
    if (lassoPoints.length >= 3 && !isClosed) {
      setIsClosed(true);
    }
  }, [lassoPoints.length, isClosed]);

  const linePoints = lassoPoints.flatMap((p) => [p.x, p.y]);
  if (isClosed && lassoPoints.length > 0) {
    const first = lassoPoints[0];
    linePoints.push(first.x, first.y);
  }

  const getMaskBase64 = useCallback(() => {
    const w = imageSize.width;
    const h = imageSize.height;
    if (!w || !h || lassoPoints.length < 3) return null;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.moveTo(lassoPoints[0].x, lassoPoints[0].y);
    for (let i = 1; i < lassoPoints.length; i++) {
      ctx.lineTo(lassoPoints[i].x, lassoPoints[i].y);
    }
    ctx.closePath();
    ctx.fill();
    return canvas.toDataURL('image/png').split(',')[1];
  }, [imageSize.width, imageSize.height, lassoPoints]);

  const handleConfirmLasso = async () => {
    if (!isClosed || lassoPoints.length < 3) {
      setError('Use “Brush select deck” to paint the deck area by dragging (no need to close a shape).');
      setErrorDetail(null);
      return;
    }
    const maskBase64 = getMaskBase64();
    if (!maskBase64) {
      setError('Could not create mask.');
      setErrorDetail(null);
      return;
    }
    setError(null);
    setErrorDetail(null);
    setLoading(true);
    try {
      const maskBlob = await getMask(uploadFile, { type: 'mask', maskBase64 });
      onDone(maskBlob, { type: 'mask', maskBase64 });
    } catch (err) {
      setError(getUserMessage(err.message) || err.message);
      setErrorDetail(formatErrorDetail(err));
    } finally {
      setLoading(false);
    }
  };

  const clearLasso = () => {
    setLassoPoints([]);
    setIsClosed(false);
    setError(null);
    setErrorDetail(null);
  };

  const showLasso = !refineMode && lassoPoints.length > 0;
  const showRefine = refineMode && maskCanvas;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <button type="button" onClick={onBack} className="text-brand hover:underline">
          ← Back
        </button>
      </div>

      {!refineMode && (
        <p className="text-sm text-slate-600">
          {autoLoading
            ? 'Detecting deck…'
            : error
              ? 'Detection failed. Use the brush to paint the deck area, or try Detect again.'
              : 'Auto-detection selects the deck area. You can also just click + drag on the image to paint the deck mask.'}
        </p>
      )}
      {refineMode && (
        <p className="text-sm text-slate-600">
          Paint the deck area: use <strong>Brush</strong> to add, <strong>Eraser</strong> to remove. Drag on the image, then confirm.
        </p>
      )}

      <div className="flex flex-wrap gap-2 items-center">
        {!refineMode && (
          <>
            {!autoLoading && (
              <button
                type="button"
                onClick={() => { autoDetectRunRef.current = true; runAutoDetect(); }}
                disabled={loading}
                className="px-4 py-2 rounded-lg font-medium text-white bg-brand disabled:opacity-50"
              >
                Detect deck again
              </button>
            )}
            {autoLoading && (
              <span className="px-4 py-2 rounded-lg bg-slate-200 text-slate-600">Detecting deck…</span>
            )}
            <button
              type="button"
              onClick={startBrushFromBlank}
              disabled={loading || autoLoading}
              className="px-4 py-2 rounded-lg font-medium border border-slate-300"
            >
              Brush select deck
            </button>
            {lassoPoints.length > 0 && (
              <button
                type="button"
                onClick={clearLasso}
                disabled={loading || autoLoading}
                className="px-3 py-2 text-sm border border-slate-300 rounded"
              >
                Clear shape
              </button>
            )}
          </>
        )}
        {refineMode && (
          <>
            <button
              type="button"
              onClick={() => setBrushAdd(true)}
              className={`px-3 py-2 text-sm rounded border ${brushAdd ? 'bg-brand text-white border-brand' : 'border-slate-300'}`}
            >
              Brush
            </button>
            <button
              type="button"
              onClick={() => setBrushAdd(false)}
              className={`px-3 py-2 text-sm rounded border ${!brushAdd ? 'bg-red-600 text-white border-red-600' : 'border-slate-300'}`}
            >
              Eraser
            </button>
            <span className="text-sm text-slate-600">Brush:</span>
            {BRUSH_SIZES.map((size, i) => (
              <button
                key={size}
                type="button"
                onClick={() => setBrushSizeIndex(i)}
                className={`w-8 h-8 rounded-full border-2 flex items-center justify-center ${brushSizeIndex === i ? 'border-brand bg-brand/20' : 'border-slate-300'}`}
                title={`${size}px`}
              >
                <span className="rounded-full bg-slate-600" style={{ width: Math.min(size / 2, 12), height: Math.min(size / 2, 12) }} />
              </button>
            ))}
            <button type="button" onClick={exitRefineMode} className="px-3 py-2 text-sm border border-slate-300 rounded">
              Start over
            </button>
          </>
        )}
      </div>

      <div
        className="border rounded-lg overflow-hidden bg-slate-100"
        style={{ maxWidth: stageW || 400, maxHeight: stageH || 400 }}
        onMouseLeave={refineMode ? handleRefinePointerUp : undefined}
      >
        <Stage
          ref={stageRef}
          width={stageW}
          height={stageH}
          scaleX={scale}
          scaleY={scale}
          onClick={refineMode ? undefined : handleStageClick}
          onMouseMove={refineMode ? handleRefinePointerMove : undefined}
          onMouseUp={refineMode ? handleRefinePointerUp : undefined}
          // Always allow brush drag; if not in refine mode we enter it automatically.
          onMouseDown={handleRefinePointerDown}
          onMouseMove={handleRefinePointerMove}
          onMouseUp={handleRefinePointerUp}
          onTouchStart={handleRefinePointerDown}
          onTouchMove={handleRefinePointerMove}
          onTouchEnd={handleRefinePointerUp}
          onDblClick={refineMode ? undefined : handleStageDblClick}
        >
          <Layer>
            {img.current && (
              <KonvaImage
                image={img.current}
                width={imageSize.width}
                height={imageSize.height}
                listening={false}
              />
            )}
            {overlayImage && (
              <KonvaImage
                image={overlayImage}
                width={imageSize.width}
                height={imageSize.height}
                listening={false}
                opacity={1}
              />
            )}
            {showLasso && (
              <>
                <Line
                  points={linePoints}
                  stroke="rgba(59, 130, 246, 0.9)"
                  strokeWidth={2}
                  fill={isClosed ? 'rgba(59, 130, 246, 0.35)' : undefined}
                  closed={isClosed}
                  listening={false}
                />
                {lassoPoints.map((p, i) => (
                  <Circle
                    key={i}
                    x={p.x}
                    y={p.y}
                    radius={i === 0 && !isClosed ? 6 : 4}
                    fill={i === 0 && !isClosed ? '#2563eb' : 'rgba(59, 130, 246, 0.8)'}
                    stroke="white"
                    strokeWidth={1}
                    listening={false}
                  />
                ))}
              </>
            )}
          </Layer>
        </Stage>
      </div>

      <ErrorDisplay message={error} detail={errorDetail} />

      <div className="flex gap-2 flex-wrap">
        {refineMode ? (
          <button
            type="button"
            onClick={handleConfirmRefined}
            disabled={loading}
            className="py-2 px-4 rounded-lg font-medium text-white bg-brand disabled:opacity-50"
          >
            {loading ? 'Creating mask…' : 'Confirm selection'}
          </button>
        ) : (
          <button
            type="button"
            onClick={handleConfirmLasso}
            disabled={loading || autoLoading || !isClosed || lassoPoints.length < 3}
            className="py-2 px-4 rounded-lg font-medium text-white bg-brand disabled:opacity-50"
          >
            {loading ? 'Creating mask…' : 'Confirm selection'}
          </button>
        )}
      </div>
    </div>
  );
}
