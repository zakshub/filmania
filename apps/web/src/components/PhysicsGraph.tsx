import { useCallback, useEffect, useRef, useState } from 'react';
import type { DimensionDefinition, GraphEdge, GraphNeighborhood, GraphNode } from '@filmania/engine';
import {
  Crosshair,
  List,
  Maximize2,
  Network,
  Pause,
  Pin,
  Play,
  RotateCcw,
  Sliders,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  DEFAULT_PHYSICS_CONFIG,
  GraphPhysicsSimulation,
  type PhysicsConfig,
  type SimNode,
} from '../graph/physics.js';

interface PhysicsGraphProps {
  readonly graph: GraphNeighborhood;
  readonly dimensions: readonly DimensionDefinition[];
  readonly selectedNodeId: string | null;
  readonly reducedMotion: boolean;
  readonly theme: 'projection' | 'programme';
  readonly onSelectNode: (nodeId: string) => void;
  readonly onRecenterNode: (nodeId: string) => void;
  readonly onToggleReducedMotion: () => void;
}

interface CameraState {
  x: number;
  y: number;
  zoom: number;
  targetX: number;
  targetY: number;
  targetZoom: number;
}

interface CanvasPalette {
  bg: string;
  nodeBg: string;
  nodeBorder: string;
  nodeFocal: string;
  nodeSelected: string;
  inkPrimary: string;
  inkSecondary: string;
  accent: string;
  cool: string;
  edgeBase: string;
  edgeActive: string;
  labelBg: string;
}

function readPalette(theme: 'projection' | 'programme'): CanvasPalette {
  if (theme === 'programme') {
    return {
      bg: '#ece6d8',
      nodeBg: '#faf7f0',
      nodeBorder: 'rgba(24, 29, 30, 0.28)',
      nodeFocal: '#b84d28',
      nodeSelected: '#22664e',
      inkPrimary: '#171c1e',
      inkSecondary: '#485250',
      accent: '#b84d28',
      cool: '#2f5f77',
      edgeBase: 'rgba(24, 29, 30, 0.22)',
      edgeActive: 'rgba(184, 77, 40, 0.88)',
      labelBg: 'rgba(250, 247, 240, 0.92)',
    };
  }
  return {
    bg: '#0a0e10',
    nodeBg: '#161e22',
    nodeBorder: 'rgba(241, 235, 224, 0.24)',
    nodeFocal: '#e48e58',
    nodeSelected: '#74ba9d',
    inkPrimary: '#f1ebe0',
    inkSecondary: '#a8b1ab',
    accent: '#e48e58',
    cool: '#6e9fb8',
    edgeBase: 'rgba(232, 224, 210, 0.22)',
    edgeActive: 'rgba(228, 142, 88, 0.9)',
    labelBg: 'rgba(13, 17, 19, 0.88)',
  };
}

function drawMiniFingerprint(
  ctx: CanvasRenderingContext2D,
  simNode: SimNode,
  dimensions: readonly DimensionDefinition[],
  palette: CanvasPalette,
  isFocal: boolean,
) {
  const count = dimensions.length || 12;
  const maxR = simNode.radius - 5;
  const minR = maxR * 0.24;
  const midR = (maxR + minR) / 2;

  ctx.save();
  ctx.beginPath();
  ctx.arc(simNode.x, simNode.y, midR, 0, Math.PI * 2);
  ctx.strokeStyle = isFocal ? 'rgba(23, 18, 13, 0.25)' : 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  for (let i = 0; i < count; i++) {
    const dim = dimensions[i]!;
    const v = simNode.node.content.scores[dim.key];
    if (typeof v !== 'number') continue;
    const angle = -Math.PI / 2 + (i / count) * Math.PI * 2;
    const norm = (Math.max(-4, Math.min(4, v)) + 4) / 8;
    const r = minR + norm * (maxR - minR);
    ctx.beginPath();
    ctx.moveTo(simNode.x + Math.cos(angle) * midR, simNode.y + Math.sin(angle) * midR);
    ctx.lineTo(simNode.x + Math.cos(angle) * r, simNode.y + Math.sin(angle) * r);
    ctx.strokeStyle = isFocal
      ? v >= 0
        ? '#17120d'
        : 'rgba(23, 18, 13, 0.45)'
      : v >= 0
        ? palette.accent
        : palette.cool;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

export function PhysicsGraph({
  graph,
  dimensions,
  selectedNodeId,
  reducedMotion,
  theme,
  onSelectNode,
  onRecenterNode,
  onToggleReducedMotion,
}: PhysicsGraphProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<GraphPhysicsSimulation | null>(null);
  const cameraRef = useRef<CameraState>({
    x: 0,
    y: 0,
    zoom: 1,
    targetX: 0,
    targetY: 0,
    targetZoom: 1,
  });

  const [viewMode, setViewMode] = useState<'canvas' | 'list'>('canvas');
  const [paused, setPaused] = useState(false);
  const [showTuning, setShowTuning] = useState(false);
  const [physicsConfig, setPhysicsConfig] = useState<PhysicsConfig>(DEFAULT_PHYSICS_CONFIG);
  const [isDraggingCanvas, setIsDraggingCanvas] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [pinnedIds, setPinnedIds] = useState<Set<string>>(new Set());

  const hoveredIdRef = useRef<string | null>(null);
  const selectedIdRef = useRef<string | null>(selectedNodeId);
  const pausedRef = useRef(paused);
  const reducedMotionRef = useRef(reducedMotion);
  const themeRef = useRef(theme);
  const dimensionsRef = useRef(dimensions);

  selectedIdRef.current = selectedNodeId;
  pausedRef.current = paused;
  reducedMotionRef.current = reducedMotion;
  themeRef.current = theme;
  dimensionsRef.current = dimensions;

  // Pointer & touch gesture refs
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragModeRef = useRef<'none' | 'node' | 'pan' | 'pinch'>('none');
  const draggedNodeIdRef = useRef<string | null>(null);
  const dragMovedDistRef = useRef(0);
  const lastPanRef = useRef({ x: 0, y: 0 });
  const lastPinchDistRef = useRef(0);
  const lastTapRef = useRef<{ id: string; time: number }>({ id: '', time: 0 });

  const fitToView = useCallback((instant = false) => {
    const sim = simRef.current;
    const el = containerRef.current;
    if (!sim || !el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const bounds = sim.getBounds();
    const w = Math.max(120, bounds.maxX - bounds.minX);
    const h = Math.max(120, bounds.maxY - bounds.minY);
    const cx = (bounds.minX + bounds.maxX) / 2;
    const cy = (bounds.minY + bounds.maxY) / 2;
    const zoom = Math.max(0.45, Math.min(1.35, Math.min(rect.width / w, rect.height / h) * 0.88));

    const cam = cameraRef.current;
    cam.targetX = cx;
    cam.targetY = cy;
    cam.targetZoom = zoom;
    if (instant || reducedMotionRef.current) {
      cam.x = cx;
      cam.y = cy;
      cam.zoom = zoom;
    }
  }, []);

  // Load or update graph into physics simulation
  useEffect(() => {
    if (!simRef.current) {
      simRef.current = new GraphPhysicsSimulation(graph, physicsConfig);
    } else {
      simRef.current.config = { ...physicsConfig };
      simRef.current.loadGraph(graph, true);
    }
    setPinnedIds(new Set());
    if (reducedMotionRef.current) {
      simRef.current.solveToEquilibrium(180);
    } else {
      // Pre-warm slightly so initial frame already has organic separation
      for (let i = 0; i < 35; i++) simRef.current.tick(1 / 60);
      simRef.current.reheat(0.85);
    }
    fitToView(reducedMotionRef.current);
    const focalNode = graph.nodes.find((n) => n.id === graph.focalId);
    if (focalNode) {
      setAnnouncement(
        `Graph centered on ${focalNode.content.displayTitle} with ${graph.nodes.length - 1} connected titles.`,
      );
    }
  }, [graph, fitToView]);

  // Sync physics config tuning
  useEffect(() => {
    if (simRef.current) {
      simRef.current.config = { ...physicsConfig };
      if (reducedMotion) {
        simRef.current.solveToEquilibrium(160);
      } else {
        simRef.current.reheat(0.65);
      }
    }
  }, [physicsConfig, reducedMotion]);

  // Coordinate conversions
  const screenToWorld = useCallback((clientX: number, clientY: number): { x: number; y: number } => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const cam = cameraRef.current;
    return {
      x: (sx - rect.width / 2) / cam.zoom + cam.x,
      y: (sy - rect.height / 2) / cam.zoom + cam.y,
    };
  }, []);

  // Main animation & rendering loop (isolated from React renders)
  useEffect(() => {
    if (viewMode !== 'canvas') return;
    let rafId = 0;
    let lastTime = performance.now();
    const frameTimes: number[] = [];

    const draw = (now: number) => {
      const dt = Math.min(0.032, Math.max(0.008, (now - lastTime) / 1000));
      const frameMs = now - lastTime;
      lastTime = now;

      frameTimes.push(frameMs);
      if (frameTimes.length > 60) frameTimes.shift();

      const canvas = canvasRef.current;
      const container = containerRef.current;
      const sim = simRef.current;

      if (canvas && container && sim) {
        const rect = container.getBoundingClientRect();
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const targetW = Math.max(1, Math.floor(rect.width * dpr));
        const targetH = Math.max(1, Math.floor(rect.height * dpr));
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }

        // Advance simulation only when active & not reduced-motion
        if (!pausedRef.current && !reducedMotionRef.current) {
          sim.tick(dt);
        }

        // Smooth camera interpolation
        const cam = cameraRef.current;
        const lerp = reducedMotionRef.current ? 1 : 0.14;
        cam.x += (cam.targetX - cam.x) * lerp;
        cam.y += (cam.targetY - cam.y) * lerp;
        cam.zoom += (cam.targetZoom - cam.zoom) * lerp;

        const ctx = canvas.getContext('2d');
        if (ctx) {
          const palette = readPalette(themeRef.current);
          ctx.save();
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

          // Background fill
          ctx.fillStyle = palette.bg;
          ctx.fillRect(0, 0, rect.width, rect.height);

          // Subtle architectural crosshair at world origin
          ctx.translate(rect.width / 2, rect.height / 2);
          ctx.scale(cam.zoom, cam.zoom);
          ctx.translate(-cam.x, -cam.y);

          const activeFocusId = hoveredIdRef.current ?? selectedIdRef.current ?? graph.focalId;
          const neighborOfActive = new Set<string>([activeFocusId]);
          for (const e of sim.edges) {
            if (e.source === activeFocusId) neighborOfActive.add(e.target);
            if (e.target === activeFocusId) neighborOfActive.add(e.source);
          }

          // 1. Draw weighted edges
          for (const edge of sim.edges) {
            const a = sim.nodeMap.get(edge.source);
            const b = sim.nodeMap.get(edge.target);
            if (!a || !b) continue;
            const isConnected = edge.source === activeFocusId || edge.target === activeFocusId;
            const strength = Math.max(0, Math.min(1, (edge.similarity - 0.55) / 0.45));

            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = isConnected ? palette.edgeActive : palette.edgeBase;
            ctx.globalAlpha = isConnected ? 0.55 + strength * 0.45 : 0.16 + strength * 0.2;
            ctx.lineWidth = isConnected ? 1.5 + strength * 2.8 : 0.9 + strength * 1.4;
            ctx.stroke();

            // Draw concise edge similarity pill on directly connected edges when zoomed comfortably
            if (isConnected && cam.zoom >= 0.72 && (hoveredIdRef.current || edge.source === selectedIdRef.current || edge.target === selectedIdRef.current)) {
              const mx = (a.x + b.x) / 2;
              const my = (a.y + b.y) / 2;
              const pctText = `${Math.round(edge.similarity * 100)}%`;
              ctx.save();
              ctx.globalAlpha = 0.92;
              ctx.font = '500 10px "JetBrains Mono", monospace';
              const tw = ctx.measureText(pctText).width + 10;
              ctx.fillStyle = palette.labelBg;
              ctx.fillRect(mx - tw / 2, my - 9, tw, 17);
              ctx.fillStyle = palette.accent;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(pctText, mx, my);
              ctx.restore();
            }
          }
          ctx.globalAlpha = 1;

          // 2. Draw film medallions & labels
          for (const simNode of sim.nodes) {
            const isFocal = simNode.id === graph.focalId || simNode.node.role === 'focal';
            const isSelected = simNode.id === selectedIdRef.current;
            const isHovered = simNode.id === hoveredIdRef.current;
            const isDimmed = activeFocusId && !neighborOfActive.has(simNode.id);

            ctx.save();
            ctx.globalAlpha = isDimmed ? 0.36 : 1;

            // Subtle selection / focal halo ring
            if (isFocal || isSelected || isHovered) {
              ctx.beginPath();
              ctx.arc(simNode.x, simNode.y, simNode.radius + 7, 0, Math.PI * 2);
              ctx.strokeStyle = isSelected ? palette.nodeSelected : palette.accent;
              ctx.lineWidth = isSelected ? 2.2 : 1.4;
              ctx.globalAlpha = isDimmed ? 0.25 : 0.65;
              ctx.stroke();
              ctx.globalAlpha = isDimmed ? 0.36 : 1;
            }

            // Medallion body
            ctx.beginPath();
            ctx.arc(simNode.x, simNode.y, simNode.radius, 0, Math.PI * 2);
            ctx.fillStyle = isFocal ? palette.nodeFocal : palette.nodeBg;
            ctx.fill();
            ctx.strokeStyle = isSelected
              ? palette.nodeSelected
              : isHovered
                ? palette.accent
                : palette.nodeBorder;
            ctx.lineWidth = isSelected || isHovered ? 2.2 : 1.25;
            ctx.stroke();

            // Data-true mini fingerprint inside each medallion
            drawMiniFingerprint(ctx, simNode, dimensionsRef.current, palette, isFocal);

            // Pin indicator dot
            if (simNode.pinned) {
              ctx.beginPath();
              ctx.arc(simNode.x + simNode.radius * 0.72, simNode.y - simNode.radius * 0.72, 4.5, 0, Math.PI * 2);
              ctx.fillStyle = palette.accent;
              ctx.fill();
            }

            // Editorial title label below medallion
            const title =
              simNode.node.content.displayTitle.length > 26
                ? `${simNode.node.content.displayTitle.slice(0, 24)}…`
                : simNode.node.content.displayTitle;
            const yearStr = simNode.node.content.releaseYear ? ` (${simNode.node.content.releaseYear})` : '';
            const fullLabel = isFocal || isSelected || isHovered ? `${title}${yearStr}` : title;

            ctx.font = isFocal
              ? '600 13px "Newsreader", Georgia, serif'
              : '500 11.5px "Plus Jakarta Sans", sans-serif';
            const textW = ctx.measureText(fullLabel).width;
            const ly = simNode.y + simNode.radius + 14;

            ctx.fillStyle = palette.labelBg;
            ctx.fillRect(simNode.x - textW / 2 - 6, ly - 9, textW + 12, 18);
            ctx.fillStyle = isFocal ? palette.accent : palette.inkPrimary;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(fullLabel, simNode.x, ly);

            ctx.restore();
          }

          ctx.restore();

          // Expose read-only diagnostic handle for automated Playwright drag & FPS verification
          const avgFrame = frameTimes.reduce((a, b) => a + b, 0) / Math.max(1, frameTimes.length);
          (window as unknown as Record<string, unknown>).__FILMANIA_GRAPH_DEBUG__ = {
            focalId: graph.focalId,
            nodeCount: sim.nodes.length,
            edgeCount: sim.edges.length,
            alpha: Number(sim.alpha.toFixed(4)),
            avgFrameMs: Number(avgFrame.toFixed(2)),
            estimatedFps: Number((1000 / Math.max(1, avgFrame)).toFixed(1)),
            camera: { x: cam.x, y: cam.y, zoom: cam.zoom },
            nodes: sim.nodes.map((n) => ({
              id: n.id,
              title: n.node.content.displayTitle,
              x: Number(n.x.toFixed(1)),
              y: Number(n.y.toFixed(1)),
              screenX: Number(((n.x - cam.x) * cam.zoom + rect.width / 2).toFixed(1)),
              screenY: Number(((n.y - cam.y) * cam.zoom + rect.height / 2).toFixed(1)),
              radius: n.radius,
              pinned: n.pinned,
            })),
          };
        }
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [viewMode, graph.focalId]);

  // Pointer & touch interactions on canvas
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const sim = simRef.current;
    if (!sim) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size === 2) {
      // Pinch zoom start
      if (dragModeRef.current === 'node') {
        sim.endDrag(false);
        draggedNodeIdRef.current = null;
      }
      const pts = Array.from(activePointersRef.current.values());
      lastPinchDistRef.current = Math.hypot(pts[1]!.x - pts[0]!.x, pts[1]!.y - pts[0]!.y);
      dragModeRef.current = 'pinch';
      setIsDraggingCanvas(true);
      return;
    }

    const world = screenToWorld(e.clientX, e.clientY);
    const hit = sim.hitTest(world.x, world.y, e.pointerType === 'touch' ? 14 : 7);
    dragMovedDistRef.current = 0;

    if (hit) {
      dragModeRef.current = 'node';
      draggedNodeIdRef.current = hit.id;
      sim.startDrag(hit.id, world.x, world.y);
      onSelectNode(hit.id);
      setIsDraggingCanvas(true);
    } else {
      dragModeRef.current = 'pan';
      lastPanRef.current = { x: e.clientX, y: e.clientY };
      setIsDraggingCanvas(true);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const sim = simRef.current;
    if (!sim) return;

    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (dragModeRef.current === 'pinch' && activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1]!.x - pts[0]!.x, pts[1]!.y - pts[0]!.y);
      if (lastPinchDistRef.current > 0) {
        const factor = dist / lastPinchDistRef.current;
        const cam = cameraRef.current;
        cam.targetZoom = Math.max(0.35, Math.min(2.6, cam.targetZoom * factor));
        cam.zoom = cam.targetZoom;
      }
      lastPinchDistRef.current = dist;
      return;
    }

    if (dragModeRef.current === 'node' && draggedNodeIdRef.current) {
      const world = screenToWorld(e.clientX, e.clientY);
      const n = sim.nodeMap.get(draggedNodeIdRef.current);
      if (n) {
        dragMovedDistRef.current += Math.hypot(world.x - n.x, world.y - n.y);
      }
      sim.moveDrag(world.x, world.y);
      return;
    }

    if (dragModeRef.current === 'pan') {
      const dx = e.clientX - lastPanRef.current.x;
      const dy = e.clientY - lastPanRef.current.y;
      lastPanRef.current = { x: e.clientX, y: e.clientY };
      const cam = cameraRef.current;
      cam.targetX -= dx / cam.zoom;
      cam.targetY -= dy / cam.zoom;
      cam.x = cam.targetX;
      cam.y = cam.targetY;
      return;
    }

    // Hover hit test
    const world = screenToWorld(e.clientX, e.clientY);
    const hit = sim.hitTest(world.x, world.y, 6);
    hoveredIdRef.current = hit?.id ?? null;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const sim = simRef.current;
    activePointersRef.current.delete(e.pointerId);

    if (dragModeRef.current === 'node' && sim) {
      const id = draggedNodeIdRef.current;
      const wasTap = dragMovedDistRef.current < 8;
      sim.endDrag(false);
      draggedNodeIdRef.current = null;

      if (wasTap && id) {
        const now = Date.now();
        if (lastTapRef.current.id === id && now - lastTapRef.current.time < 340) {
          onRecenterNode(id);
          lastTapRef.current = { id: '', time: 0 };
        } else {
          lastTapRef.current = { id, time: now };
        }
      }
    }

    if (activePointersRef.current.size === 0) {
      dragModeRef.current = 'none';
      setIsDraggingCanvas(false);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const cam = cameraRef.current;
    const factor = e.deltaY < 0 ? 1.14 : 0.88;
    cam.targetZoom = Math.max(0.35, Math.min(2.6, cam.targetZoom * factor));
  };

  const handleZoomStep = (factor: number) => {
    const cam = cameraRef.current;
    cam.targetZoom = Math.max(0.35, Math.min(2.6, cam.targetZoom * factor));
  };

  const handleResetLayout = () => {
    if (!simRef.current) return;
    simRef.current.loadGraph(graph, false);
    setPinnedIds(new Set());
    if (reducedMotion) simRef.current.solveToEquilibrium(180);
    else simRef.current.reheat(0.95);
    fitToView(false);
  };

  const handleTogglePinSelected = () => {
    if (!simRef.current || !selectedNodeId) return;
    const isNowPinned = simRef.current.togglePin(selectedNodeId);
    setPinnedIds((prev) => {
      const next = new Set(prev);
      if (isNowPinned) next.add(selectedNodeId);
      else next.delete(selectedNodeId);
      return next;
    });
  };

  // Helper for accessible list view: compute edges per node
  const edgesForNode = (nodeId: string): GraphEdge[] =>
    graph.edges
      .filter((e) => e.source === nodeId || e.target === nodeId)
      .sort((a, b) => b.similarity - a.similarity);

  const selectedIsPinned = selectedNodeId ? pinnedIds.has(selectedNodeId) : false;

  return (
    <div className="graph-stage" aria-label="Cinematic relationship graph">
      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>

      {/* Graph top bar: Spatial vs List alternative + Physics Tuning + Reduced Motion */}
      <div className="graph-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <div className="domain-toggle" role="group" aria-label="Graph representation mode">
            <button
              type="button"
              aria-pressed={viewMode === 'canvas'}
              onClick={() => setViewMode('canvas')}
            >
              <Network size={14} style={{ verticalAlign: '-2px', marginRight: 5 }} />
              Spatial Graph
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'list'}
              onClick={() => setViewMode('list')}
            >
              <List size={14} style={{ verticalAlign: '-2px', marginRight: 5 }} />
              Accessible Table
            </button>
          </div>

          <button
            type="button"
            className="btn btn-sm"
            aria-pressed={reducedMotion}
            onClick={onToggleReducedMotion}
          >
            Reduced Motion: {reducedMotion ? 'On' : 'Off'}
          </button>

          {viewMode === 'canvas' && (
            <button
              type="button"
              className="btn btn-sm"
              aria-expanded={showTuning}
              onClick={() => setShowTuning((v) => !v)}
            >
              <Sliders size={14} /> Physics
            </button>
          )}
        </div>

        <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
          {graph.nodes.length} films · {graph.edges.length} explained links
        </span>
      </div>

      {/* Optional Physics Tuning Strip */}
      {showTuning && viewMode === 'canvas' && (
        <div
          style={{
            padding: '12px 20px',
            background: 'var(--surface-1)',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '20px',
            alignItems: 'center',
            fontSize: '0.78rem',
          }}
        >
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 140 }}>
            <span className="mono">Spring tension ({physicsConfig.springStrength.toFixed(2)})</span>
            <input
              type="range"
              min={0.25}
              max={1.6}
              step={0.05}
              value={physicsConfig.springStrength}
              onChange={(e) =>
                setPhysicsConfig((c) => ({ ...c, springStrength: Number(e.target.value) }))
              }
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 140 }}>
            <span className="mono">Repulsion ({Math.round(physicsConfig.repulsion / 1000)}k)</span>
            <input
              type="range"
              min={10000}
              max={50000}
              step={2000}
              value={physicsConfig.repulsion}
              onChange={(e) =>
                setPhysicsConfig((c) => ({ ...c, repulsion: Number(e.target.value) }))
              }
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 140 }}>
            <span className="mono">Damping ({physicsConfig.damping.toFixed(2)})</span>
            <input
              type="range"
              min={0.74}
              max={0.93}
              step={0.01}
              value={physicsConfig.damping}
              onChange={(e) =>
                setPhysicsConfig((c) => ({ ...c, damping: Number(e.target.value) }))
              }
            />
          </label>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setPhysicsConfig(DEFAULT_PHYSICS_CONFIG)}
          >
            Default Physics
          </button>
        </div>
      )}

      {viewMode === 'canvas' ? (
        <div className="graph-canvas-wrap" ref={containerRef}>
          {/* Keyboard-accessible node navigation twin with Arrow/Home/End roving focus */}
          <div
            className="graph-kbd-rail"
            role="group"
            aria-label="Keyboard graph nodes (use Arrow keys to navigate neighbors, Enter to recenter)"
            onKeyDown={(e) => {
              const buttons = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('button'));
              const curIdx = buttons.indexOf(document.activeElement as HTMLButtonElement);
              if (curIdx === -1 || buttons.length === 0) return;
              if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                e.preventDefault();
                buttons[(curIdx + 1) % buttons.length]?.focus();
              } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                e.preventDefault();
                buttons[(curIdx - 1 + buttons.length) % buttons.length]?.focus();
              } else if (e.key === 'Home') {
                e.preventDefault();
                buttons[0]?.focus();
              } else if (e.key === 'End') {
                e.preventDefault();
                buttons[buttons.length - 1]?.focus();
              }
            }}
          >
            {graph.nodes.map((node: GraphNode) => (
              <button
                key={node.id}
                type="button"
                className="graph-kbd-node"
                onFocus={() => {
                  onSelectNode(node.id);
                  setAnnouncement(
                    `Focused ${node.content.displayTitle}, ${Math.round(node.similarityToFocus * 100)}% profile closeness to center, ${node.degree} connections. Press Enter to recenter.`,
                  );
                }}
                onClick={() => onRecenterNode(node.id)}
              >
                {node.content.displayTitle} ({Math.round(node.similarityToFocus * 100)}%) — Enter to recenter
              </button>
            ))}
          </div>

          <canvas
            ref={canvasRef}
            className={`graph-canvas ${isDraggingCanvas ? 'is-dragging' : ''}`}
            data-testid="physics-graph-canvas"
            aria-label="Interactive film relationship canvas. Drag films to explore spring connections, double-click to recenter, or switch to Accessible Table view."
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={handleWheel}
          />

          <div className="graph-floating-controls" role="toolbar" aria-label="Graph viewport controls">
            <button
              type="button"
              className="icon-btn"
              aria-label="Zoom in"
              title="Zoom in"
              onClick={() => handleZoomStep(1.25)}
            >
              <ZoomIn size={16} />
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label="Zoom out"
              title="Zoom out"
              onClick={() => handleZoomStep(0.8)}
            >
              <ZoomOut size={16} />
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label="Fit graph to view"
              title="Fit to view"
              onClick={() => fitToView(false)}
            >
              <Maximize2 size={16} />
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label="Reset node layout"
              title="Reset layout"
              onClick={handleResetLayout}
            >
              <RotateCcw size={16} />
            </button>
            {!reducedMotion && (
              <button
                type="button"
                className="icon-btn"
                aria-label={paused ? 'Resume simulation' : 'Pause simulation'}
                title={paused ? 'Resume simulation' : 'Pause simulation'}
                onClick={() => setPaused((p) => !p)}
              >
                {paused ? <Play size={16} /> : <Pause size={16} />}
              </button>
            )}
            {selectedNodeId && (
              <button
                type="button"
                className="icon-btn"
                aria-pressed={selectedIsPinned}
                aria-label={selectedIsPinned ? 'Unpin selected film' : 'Pin selected film'}
                title={selectedIsPinned ? 'Unpin node' : 'Pin node'}
                onClick={handleTogglePinSelected}
              >
                <Pin size={16} />
              </button>
            )}
          </div>

          <div className="graph-legend">
            Drag any film · Fling to release · Double-click to recenter · Line weight = 12D similarity
          </div>
        </div>
      ) : (
        /* Accessible non-spatial table & list twin */
        <div style={{ padding: '20px', overflowY: 'auto', flex: 1 }}>
          <p style={{ color: 'var(--ink-secondary)', fontSize: '0.88rem', marginBottom: 14 }}>
            {graph.edgeMappingNote}
          </p>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Role</th>
                  <th>Closeness to Center</th>
                  <th>Strongest Shared Qualities</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {graph.nodes.map((n) => {
                  const topEdge = edgesForNode(n.id)[0];
                  return (
                    <tr key={n.id}>
                      <td>
                        <strong>{n.content.displayTitle}</strong>
                        {n.content.releaseYear ? (
                          <span className="mono" style={{ marginLeft: 6, color: 'var(--ink-muted)' }}>
                            {n.content.releaseYear}
                          </span>
                        ) : null}
                      </td>
                      <td className="mono" style={{ textTransform: 'uppercase', fontSize: '0.72rem' }}>
                        {n.role}
                      </td>
                      <td className="mono">{Math.round(n.similarityToFocus * 100)}%</td>
                      <td>
                        {topEdge
                          ? topEdge.sharedDimensions.map((d) => d.label).join(', ')
                          : n.dominantDimensions.map((d) => d.label).join(', ')}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => onSelectNode(n.id)}
                          >
                            Inspect
                          </button>
                          {n.id !== graph.focalId && (
                            <button
                              type="button"
                              className="btn btn-sm btn-primary"
                              onClick={() => onRecenterNode(n.id)}
                            >
                              <Crosshair size={13} /> Center
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
