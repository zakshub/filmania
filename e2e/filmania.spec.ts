import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

interface GraphDebugSnapshot {
  focalId: string;
  nodeCount: number;
  edgeCount: number;
  alpha: number;
  avgFrameMs: number;
  estimatedFps: number;
  nodes: {
    id: string;
    title: string;
    x: number;
    y: number;
    screenX: number;
    screenY: number;
    radius: number;
    pinned: boolean;
  }[];
}

test.describe('FILMANIA End-to-End Discovery, Physics Graph, Library, Mobile & A11y', () => {
  test('Mode A & Mode B discovery, explanations, comparison, and personal library + taste flow', async ({
    page,
    isMobile,
  }) => {
    await page.goto('/');

    // Provenance banner must disclose synthetic test fixtures honestly
    await expect(page.getByRole('note')).toContainText('SYNTHETIC FIXTURE MODE');

    // Mode A — Describe what you want
    await expect(page.getByRole('heading', { name: /Find your kind/i })).toBeVisible();
    await page.getByRole('button', { name: 'Cerebral Sci-Fi' }).click();
    const firstResult = page.getByTestId('result-item-1');
    await expect(firstResult).toBeVisible();
    await expect(firstResult).toContainText(/closeness/i);
    await expect(firstResult).toContainText(/Action and battle:/i);
    await expect(firstResult).toContainText(/Sci-fi:/i);
    const topTitle = (await firstResult.locator('.result-title-btn').textContent())?.trim() ?? '';
    expect(topTitle.length).toBeGreaterThan(5);

    // Expand Why it matches explanation
    await firstResult.getByRole('button', { name: /Why it matches/i }).click();
    await expect(firstResult).toContainText('Influencing preferences');
    await expect(firstResult).toContainText('Evidence & confidence');

    // Record Watchlist & Like actions
    await firstResult.getByRole('button', { name: /Watchlist/i }).click();
    await expect(page.getByRole('status')).toContainText('Added to Watchlist');
    await firstResult.getByRole('button', { name: `Like ${topTitle}`, exact: true }).click();
    await expect(page.getByRole('status')).toContainText('Recorded Like signal');

    // Add first two results to Compare
    await firstResult.getByRole('button', { name: /Compare/i }).click();
    await page.getByTestId('result-item-2').getByRole('button', { name: /Compare/i }).click();

    // Switch to Mode B — Start from films you like
    await page.getByRole('tab', { name: /Start from films you like/i }).click();
    const refInput = page.getByPlaceholder(/Search films by title or year/i);
    await refInput.fill('Velvet Ledger');
    await page.getByRole('button', { name: /Synthetic Study 05: Velvet Ledger/i }).click();
    await expect(page.getByTestId('result-item-1')).toContainText('Concrete Alibi');

    // Navigate to Compare view
    if (isMobile) {
      await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('button', { name: /Compare/i }).click();
    } else {
      await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('button', { name: /Compare/i }).click();
    }
    await expect(page.getByRole('heading', { name: /Compare cinematic profiles/i })).toBeVisible();
    await expect(page.getByText(/Pairwise Profile Closeness/i)).toBeVisible();

    // Navigate to My Library and verify Watchlist item persisted
    if (isMobile) {
      await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('button', { name: /Library/i }).click();
    } else {
      await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('button', { name: /My Library/i }).click();
    }
    await expect(page.getByRole('heading', { name: 'My Library' })).toBeVisible();
    await expect(page.getByRole('button', { name: topTitle })).toBeVisible();

    // Navigate to Taste Profile and verify Enduring Taste computed from explicit signal
    if (isMobile) {
      await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('button', { name: /Taste/i }).click();
    } else {
      await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('button', { name: /Taste Profile/i }).click();
    }
    await expect(page.getByRole('heading', { name: /Your Evolving Taste Profile/i })).toBeVisible();
    await expect(page.getByText(/positive/i)).toBeVisible();

    // Zero horizontal overflow check (critical for mobile ergonomics)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test('Interactive physics graph drag, momentum, settling, accessible table & reduced motion', async ({
    page,
    isMobile,
  }) => {
    await page.goto('/');
    if (isMobile) {
      await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('button', { name: /Graph/i }).click();
    } else {
      await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('button', { name: /Explore Graph/i }).click();
    }

    const canvas = page.getByTestId('physics-graph-canvas');
    await expect(canvas).toBeVisible();

    // Wait for physics debug handle to populate
    await page.waitForFunction(
      () => Boolean((window as unknown as Record<string, unknown>).__FILMANIA_GRAPH_DEBUG__),
    );

    const before = (await page.evaluate(
      () => (window as unknown as Record<string, unknown>).__FILMANIA_GRAPH_DEBUG__,
    )) as GraphDebugSnapshot;
    expect(before.nodeCount).toBeGreaterThanOrEqual(8);
    expect(before.edgeCount).toBeGreaterThanOrEqual(7);

    // Perform an actual pointer drag on a neighbor node across the canvas
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    const targetNode = before.nodes[1]!;
    const startX = box!.x + targetNode.screenX;
    const startY = box!.y + targetNode.screenY;

    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(startX + 95, startY + 55, { steps: 10 });
    await page.mouse.up();

    // Give physics ~450ms to propagate spring forces & damp
    await page.waitForTimeout(450);

    const after = (await page.evaluate(
      () => (window as unknown as Record<string, unknown>).__FILMANIA_GRAPH_DEBUG__,
    )) as GraphDebugSnapshot;
    const movedNode = after.nodes.find((n) => n.id === targetNode.id)!;
    const displacement = Math.hypot(movedNode.x - targetNode.x, movedNode.y - targetNode.y);
    expect(displacement).toBeGreaterThan(10);

    // Record measured frame performance in test output
    console.log(
      `[GRAPH PERF ${isMobile ? 'mobile-393' : 'desktop-1440'}] nodes=${after.nodeCount} edges=${after.edgeCount} avgFrameMs=${after.avgFrameMs} fps=${after.estimatedFps} dragDisp=${displacement.toFixed(1)}px`,
    );

    // Switch to Reduced Motion and verify equilibrium
    await page.getByRole('button', { name: /Reduced Motion/i }).click();
    await page.waitForTimeout(100);
    const reduced = (await page.evaluate(
      () => (window as unknown as Record<string, unknown>).__FILMANIA_GRAPH_DEBUG__,
    )) as GraphDebugSnapshot;
    expect(reduced.alpha).toBe(0);

    // Switch to Accessible Table alternative and verify semantic table rows
    await page.getByRole('button', { name: /Accessible Table/i }).click();
    await expect(page.getByRole('table')).toBeVisible();
    await expect(page.getByRole('columnheader', { name: /Closeness to Center/i })).toBeVisible();
  });

  test('WCAG 2.2 AA automated axe-core scan across themes and views', async ({ page, isMobile }) => {
    await page.goto('/');
    await expect(page.getByTestId('result-item-1')).toBeVisible();

    // Check dark theme (Projection Room)
    const darkScan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
    const darkCritical = darkScan.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious',
    );
    expect(darkCritical, JSON.stringify(darkCritical, null, 2)).toEqual([]);

    // Switch to light companion theme (Archival Programme) and scan again
    await page.getByRole('button', { name: /Switch to Archival Programme light theme/i }).click();
    const lightScan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
    const lightCritical = lightScan.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious',
    );
    expect(lightCritical, JSON.stringify(lightCritical, null, 2)).toEqual([]);

    // Check Explore Graph + Accessible Table
    if (isMobile) {
      await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('button', { name: /Graph/i }).click();
    } else {
      await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('button', { name: /Explore Graph/i }).click();
    }
    await expect(page.getByTestId('physics-graph-canvas')).toBeVisible();
    const graphScan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
    const graphCritical = graphScan.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious',
    );
    expect(graphCritical, JSON.stringify(graphCritical, null, 2)).toEqual([]);
  });

  test('URL state persistence across reload, collection rename, taste timeline, and graph arrow-key navigation', async ({
    page,
    isMobile,
  }) => {
    await page.goto('/');
    await expect(page.getByTestId('result-item-1')).toBeVisible();

    // Select a preset and confirm URL updates with dims query param
    await page.getByRole('button', { name: 'Cerebral Sci-Fi' }).click();
    await expect(page).toHaveURL(/dims=.*scifi/);
    const urlBeforeReload = page.url();

    // Reload and confirm URL query state survives reload
    await page.reload();
    await expect(page.getByTestId('result-item-1')).toBeVisible();
    expect(page.url()).toContain('scifi');
    expect(urlBeforeReload).toContain('scifi');

    // Record a signal and check Monthly taste timeline in Taste Profile
    await page.getByTestId('result-item-1').getByRole('button', { name: /Watchlist/i }).click();
    if (isMobile) {
      await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('button', { name: /Taste/i }).click();
    } else {
      await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('button', { name: /Taste Profile/i }).click();
    }
    await expect(page.getByRole('heading', { name: /Monthly taste timeline/i })).toBeVisible();

    // Navigate to My Library -> Collections, create & rename a collection
    if (isMobile) {
      await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('button', { name: /Library/i }).click();
    } else {
      await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('button', { name: /My Library/i }).click();
    }
    await page.getByRole('tab', { name: /Collections/i }).click();
    await page.getByLabel('Collection name').fill('Late Night Noir');
    await page.getByRole('button', { name: /Create Collection/i }).click();
    await expect(page.getByRole('heading', { name: 'Late Night Noir' })).toBeVisible();

    await page.getByRole('button', { name: 'Rename collection Late Night Noir' }).click();
    const renameInput = page.getByLabel('New collection name');
    await renameInput.fill('Midnight Neo-Noir');
    await page.getByRole('button', { name: 'Save Name', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Midnight Neo-Noir' })).toBeVisible();

    // Check arrow-key roving focus in Explore Graph keyboard rail
    if (isMobile) {
      await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('button', { name: /Graph/i }).click();
    } else {
      await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('button', { name: /Explore Graph/i }).click();
    }
    const railButtons = page.locator('.graph-kbd-rail button');
    await expect(railButtons.first()).toBeVisible();
    await railButtons.first().focus();
    await page.keyboard.press('ArrowRight');
    await expect(railButtons.nth(1)).toBeFocused();
  });
});

