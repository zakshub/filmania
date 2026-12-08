import type { GraphEdge, GraphNeighborhood, GraphNode } from '@filmania/engine';

export interface SimNode {
  readonly id: string;
  readonly node: GraphNode;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  mass: number;
  pinned: boolean;
  dragging: boolean;
}

export interface PhysicsConfig {
  /** Hooke spring stiffness multiplier (0.2 .. 2.0) */
  springStrength: number;
  /** Coulomb many-body repulsion strength (8000 .. 60000) */
  repulsion: number;
  /** Per-step velocity damping (0.72 .. 0.94) */
  damping: number;
  /** Extra padding between node bounding circles */
  collisionPadding: number;
  /** Gentle gravity toward origin so disconnected constellations stay framed */
  centerGravity: number;
}

export const DEFAULT_PHYSICS_CONFIG: PhysicsConfig = {
  springStrength: 0.72,
  repulsion: 30000,
  damping: 0.86,
  collisionPadding: 34,
  centerGravity: 0.02,
};

/**
 * Pure, DOM-free physics simulation for FILMANIA's cinematic relationship graph.
 * Implements:
 * - Hooke's law link springs with similarity-scaled resting distance
 * - Inverse-square node repulsion
 * - Elastic circle collision separation
 * - Focal gravity + optional pinning
 * - Pointer/touch drag velocity tracking & fling momentum on release
 * - Alpha cooling for smooth settling without chaotic oscillation
 * - Deterministic synchronous equilibrium solver for reduced-motion mode
 */
export class GraphPhysicsSimulation {
  readonly nodes: SimNode[] = [];
  readonly nodeMap = new Map<string, SimNode>();
  readonly edges: GraphEdge[] = [];
  config: PhysicsConfig;
  alpha = 1;
  readonly minAlpha = 0.004;

  private dragVelX = 0;
  private dragVelY = 0;
  private activeDragId: string | null = null;

  constructor(graph: GraphNeighborhood, config: Partial<PhysicsConfig> = {}) {
    this.config = { ...DEFAULT_PHYSICS_CONFIG, ...config };
    this.loadGraph(graph);
  }

  loadGraph(graph: GraphNeighborhood, preserveExistingPositions = true): void {
    const prevPositions = new Map<string, { x: number; y: number }>();
    if (preserveExistingPositions) {
      for (const n of this.nodes) {
        prevPositions.set(n.id, { x: n.x, y: n.y });
      }
    }

    this.nodes.length = 0;
    this.nodeMap.clear();
    this.edges.length = 0;
    this.edges.push(...graph.edges);

    const nonFocalCount = Math.max(1, graph.nodes.length - 1);
    let ringIdx = 0;

    for (const gNode of graph.nodes) {
      const isFocal = gNode.id === graph.focalId || gNode.role === 'focal';
      const radius = isFocal ? 38 : 26 + Math.round(gNode.similarityToFocus * 6);
      const prev = prevPositions.get(gNode.id);

      let x = 0;
      let y = 0;
      if (prev) {
        x = prev.x;
        y = prev.y;
      } else if (!isFocal) {
        // Deterministic golden-angle / radial placement scaled by inverse similarity
        const angle = (ringIdx / nonFocalCount) * Math.PI * 2 - Math.PI / 2;
        const dist = 155 + (1 - gNode.similarityToFocus) * 195 + (ringIdx % 2) * 32;
        x = Math.cos(angle) * dist;
        y = Math.sin(angle) * dist;
        ringIdx++;
      }

      const simNode: SimNode = {
        id: gNode.id,
        node: gNode,
        x,
        y,
        vx: 0,
        vy: 0,
        radius,
        mass: isFocal ? 2.1 : 1.0,
        pinned: false,
        dragging: false,
      };
      this.nodes.push(simNode);
      this.nodeMap.set(simNode.id, simNode);
    }

    this.alpha = 1;
  }

  reheat(targetAlpha = 0.78): void {
    this.alpha = Math.max(this.alpha, Math.min(1, targetAlpha));
  }

  startDrag(nodeId: string, worldX: number, worldY: number): boolean {
    const n = this.nodeMap.get(nodeId);
    if (!n) return false;
    this.activeDragId = nodeId;
    n.dragging = true;
    n.vx = 0;
    n.vy = 0;
    this.dragVelX = 0;
    this.dragVelY = 0;
    n.x = worldX;
    n.y = worldY;
    this.reheat(0.85);
    return true;
  }

  moveDrag(worldX: number, worldY: number): void {
    if (!this.activeDragId) return;
    const n = this.nodeMap.get(this.activeDragId);
    if (!n) return;
    const dx = worldX - n.x;
    const dy = worldY - n.y;
    // Exponential moving average of pointer velocity for realistic fling release
    this.dragVelX = this.dragVelX * 0.55 + dx * 0.45;
    this.dragVelY = this.dragVelY * 0.55 + dy * 0.45;
    n.x = worldX;
    n.y = worldY;
    n.vx = 0;
    n.vy = 0;
    this.reheat(0.65);
  }

  endDrag(pinOnRelease = false): void {
    if (!this.activeDragId) return;
    const n = this.nodeMap.get(this.activeDragId);
    if (n) {
      n.dragging = false;
      n.pinned = pinOnRelease;
      if (!pinOnRelease) {
        // Clamped fling inertia so release feels weighty yet never shoots offscreen
        const maxReleaseSpeed = 16;
        const speed = Math.hypot(this.dragVelX, this.dragVelY);
        const scale = speed > maxReleaseSpeed ? maxReleaseSpeed / speed : 1;
        n.vx = this.dragVelX * scale * 0.85;
        n.vy = this.dragVelY * scale * 0.85;
      }
      this.reheat(0.72);
    }
    this.activeDragId = null;
  }

  togglePin(nodeId: string): boolean {
    const n = this.nodeMap.get(nodeId);
    if (!n) return false;
    n.pinned = !n.pinned;
    if (!n.pinned) this.reheat(0.5);
    return n.pinned;
  }

  /**
   * Advances simulation by one clamped timestep. Returns current kinetic energy.
   */
  tick(dt = 1 / 60): number {
    const stepScale = Math.min(2, Math.max(0.5, dt * 60));
    const nCount = this.nodes.length;
    if (nCount === 0) return 0;

    if (this.alpha < this.minAlpha && !this.activeDragId) {
      return 0;
    }

    const { springStrength, repulsion, damping, collisionPadding, centerGravity } = this.config;
    const fx = new Float64Array(nCount);
    const fy = new Float64Array(nCount);
    const indexById = new Map<string, number>();
    for (let i = 0; i < nCount; i++) {
      indexById.set(this.nodes[i]!.id, i);
    }

    // 1. Many-body repulsion + soft collision push
    for (let i = 0; i < nCount; i++) {
      const a = this.nodes[i]!;
      for (let j = i + 1; j < nCount; j++) {
        const b = this.nodes[j]!;
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let distSq = dx * dx + dy * dy;
        if (distSq < 1) {
          dx = (i % 2 === 0 ? 1 : -1) * 0.8;
          dy = (j % 2 === 0 ? -1 : 1) * 0.8;
          distSq = dx * dx + dy * dy;
        }
        const dist = Math.sqrt(distSq);
        const nx = dx / dist;
        const ny = dy / dist;

        // Repulsion force (capped at short distances to avoid explosions)
        const repForce = Math.min(28, repulsion / (distSq + 640));
        fx[i]! -= nx * repForce;
        fy[i]! -= ny * repForce;
        fx[j]! += nx * repForce;
        fy[j]! += ny * repForce;

        // Collision overlap push
        const minDist = a.radius + b.radius + collisionPadding;
        if (dist < minDist) {
          const overlap = minDist - dist;
          const push = overlap * 0.42;
          fx[i]! -= nx * push;
          fy[i]! -= ny * push;
          fx[j]! += nx * push;
          fy[j]! += ny * push;
        }
      }
    }

    // 2. Hooke's law link springs
    for (const edge of this.edges) {
      const ia = indexById.get(edge.source);
      const ib = indexById.get(edge.target);
      if (ia === undefined || ib === undefined) continue;
      const a = this.nodes[ia]!;
      const b = this.nodes[ib]!;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 1;

      const idealLength =
        edge.kind === 'focal-neighbor'
          ? 140 + (1 - edge.similarity) * 210
          : 155 + (1 - edge.similarity) * 230;
      const stiffness =
        (edge.kind === 'focal-neighbor' ? 0.048 : 0.022) *
        springStrength *
        (0.45 + edge.similarity * edge.similarity);

      const displacement = dist - idealLength;
      const force = displacement * stiffness;
      const nx = dx / dist;
      const ny = dy / dist;

      fx[ia]! += nx * force;
      fy[ia]! += ny * force;
      fx[ib]! -= nx * force;
      fy[ib]! -= ny * force;
    }

    // 3. Centering gravity + velocity integration
    let totalEnergy = 0;
    const damp = Math.pow(damping, stepScale);
    const alphaScale = Math.max(0.25, this.alpha);

    for (let i = 0; i < nCount; i++) {
      const n = this.nodes[i]!;
      if (n.dragging || n.pinned) {
        n.vx = 0;
        n.vy = 0;
        continue;
      }

      const grav = n.node.role === 'focal' ? centerGravity * 3.2 : centerGravity;
      fx[i]! -= n.x * grav;
      fy[i]! -= n.y * grav;

      const ax = (fx[i]! / n.mass) * alphaScale;
      const ay = (fy[i]! / n.mass) * alphaScale;

      n.vx = (n.vx + ax * stepScale) * damp;
      n.vy = (n.vy + ay * stepScale) * damp;

      // Clamp velocity to guarantee bounded, stable motion
      const maxSpeed = 24;
      const speed = Math.hypot(n.vx, n.vy);
      if (speed > maxSpeed) {
        n.vx = (n.vx / speed) * maxSpeed;
        n.vy = (n.vy / speed) * maxSpeed;
      }

      n.x += n.vx * stepScale;
      n.y += n.vy * stepScale;
      totalEnergy += n.vx * n.vx + n.vy * n.vy;
    }

    // 4. Hard position collision pass to guarantee zero overlapping medallions
    for (let i = 0; i < nCount; i++) {
      const a = this.nodes[i]!;
      for (let j = i + 1; j < nCount; j++) {
        const b = this.nodes[j]!;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.01;
        const minDist = a.radius + b.radius + collisionPadding * 0.65;
        if (dist < minDist) {
          const shift = (minDist - dist) * 0.5;
          const nx = dx / dist;
          const ny = dy / dist;
          if (!a.dragging && !a.pinned) {
            a.x -= nx * shift;
            a.y -= ny * shift;
          }
          if (!b.dragging && !b.pinned) {
            b.x += nx * shift;
            b.y += ny * shift;
          }
        }
      }
    }

    // Alpha cooling
    if (!this.activeDragId) {
      this.alpha *= 0.991;
      if (totalEnergy < 0.02 && this.alpha < 0.08) {
        this.alpha = 0;
      }
    }

    return totalEnergy;
  }

  /**
   * Synchronously solves to a calm, collision-free equilibrium (used for reduced-motion mode
   * and deterministic testing).
   */
  solveToEquilibrium(iterations = 180): void {
    this.alpha = 1;
    for (let i = 0; i < iterations; i++) {
      this.tick(1 / 60);
    }
    for (const n of this.nodes) {
      n.vx = 0;
      n.vy = 0;
    }
    this.alpha = 0;
  }

  getBounds(): { minX: number; maxX: number; minY: number; maxY: number } {
    if (this.nodes.length === 0) return { minX: -200, maxX: 200, minY: -200, maxY: 200 };
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const n of this.nodes) {
      minX = Math.min(minX, n.x - n.radius - 60);
      maxX = Math.max(maxX, n.x + n.radius + 60);
      minY = Math.min(minY, n.y - n.radius - 40);
      maxY = Math.max(maxY, n.y + n.radius + 54);
    }
    return { minX, maxX, minY, maxY };
  }

  hitTest(worldX: number, worldY: number, extraHitRadius = 8): SimNode | null {
    for (let i = this.nodes.length - 1; i >= 0; i--) {
      const n = this.nodes[i]!;
      const d = Math.hypot(worldX - n.x, worldY - n.y);
      if (d <= n.radius + extraHitRadius) {
        return n;
      }
    }
    return null;
  }
}
