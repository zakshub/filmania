import { describe, expect, it } from 'vitest';
import { buildFocalGraph, type ContentRecord } from '@filmania/engine';
import { GraphPhysicsSimulation } from './physics.js';

function makeSampleCatalog(): ContentRecord[] {
  return Array.from({ length: 10 }, (_, i) => ({
    id: `f-${i}`,
    kind: 'film',
    domain: 'film',
    canonicalTitle: `Synthetic Film ${i}`,
    displayTitle: `Synthetic Film ${i}`,
    releaseYear: 2010 + i,
    externalIds: {},
    scores: {
      scifi: -2 + i * 0.5,
      intellectual: 2.5 - i * 0.3,
      romance: (i % 3) - 1,
      action_and_battle: -1 + i * 0.4,
      horror: -2 + (i % 4),
      child_suitability: -1,
      criminal_intrigue: 0.5,
      debauchery: -0.5,
      us_minority_representation: 0.2,
      water_and_scenery_focus: 1.2,
      cult_following: 1.5,
      music_focus: -1.1,
    },
    provenance: { provider: 'Test', datasetVersion: 'v1', synthetic: true },
  }));
}

describe('GraphPhysicsSimulation', () => {
  it('settles smoothly via damping and prevents node overlap', () => {
    const cat = makeSampleCatalog();
    const graph = buildFocalGraph(cat[0]!, cat, { limit: 8 });
    const sim = new GraphPhysicsSimulation(graph);

    let lastEnergy = 0;
    for (let i = 0; i < 240; i++) {
      lastEnergy = sim.tick(1 / 60);
    }

    // Should calm down without chaotic oscillation
    expect(lastEnergy).toBeLessThan(1.5);

    // Verify collision separation between all node pairs
    for (let i = 0; i < sim.nodes.length; i++) {
      for (let j = i + 1; j < sim.nodes.length; j++) {
        const a = sim.nodes[i]!;
        const b = sim.nodes[j]!;
        const dist = Math.hypot(b.x - a.x, b.y - a.y);
        expect(dist).toBeGreaterThanOrEqual(a.radius + b.radius);
      }
    }
  });

  it('tracks drag velocity, imparts release momentum, and tugs connected neighbors via springs', () => {
    const cat = makeSampleCatalog();
    const graph = buildFocalGraph(cat[0]!, cat, { limit: 6 });
    const sim = new GraphPhysicsSimulation(graph);
    sim.solveToEquilibrium(120);

    const dragged = sim.nodes[1]!;
    const neighbor = sim.nodes[0]!;
    const initNeighborX = neighbor.x;

    sim.startDrag(dragged.id, dragged.x, dragged.y);
    sim.moveDrag(dragged.x + 120, dragged.y + 40);
    sim.moveDrag(dragged.x + 80, dragged.y + 20);
    sim.endDrag(false);

    // Imparted non-zero bounded release velocity
    expect(Math.hypot(dragged.vx, dragged.vy)).toBeGreaterThan(0.5);
    expect(Math.hypot(dragged.vx, dragged.vy)).toBeLessThanOrEqual(16);

    for (let i = 0; i < 30; i++) sim.tick(1 / 60);
    // Focal neighbor should have responded to the spring pull
    expect(neighbor.x).toBeGreaterThan(initNeighborX + 1);
  });

  it('solves deterministically to equilibrium for reduced-motion mode', () => {
    const cat = makeSampleCatalog();
    const graph = buildFocalGraph(cat[0]!, cat, { limit: 7 });
    const sim = new GraphPhysicsSimulation(graph);
    sim.solveToEquilibrium(180);
    expect(sim.alpha).toBe(0);
    expect(sim.nodes.every((n) => n.vx === 0 && n.vy === 0)).toBe(true);
  });
});
