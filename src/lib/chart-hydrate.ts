import Chart from 'chart.js/auto';
import type { ChartConfiguration } from 'chart.js';

import { buildMarkdownChartConfig } from './chart-config';

function showChartError(node: HTMLElement, message: string) {
  node.classList.add('md-chart-error');
  node.textContent = message;
}

export function destroyMarkdownCharts(root: ParentNode = document) {
  for (const canvas of root.querySelectorAll<HTMLCanvasElement>('canvas')) {
    Chart.getChart(canvas)?.destroy();
  }
}

export function hydrateMarkdownCharts(root: ParentNode = document) {
  const nodes = root.querySelectorAll<HTMLElement>('.md-chart[data-chart]');
  for (const node of nodes) {
    if (node.dataset.chartHydrated === '1') continue;
    const raw = node.dataset.chart;
    if (!raw) continue;

    let payload: unknown;
    try {
      payload = JSON.parse(raw);
    } catch {
      showChartError(node, '图表配置解析失败，请检查 JSON 格式。');
      continue;
    }

    const config = buildMarkdownChartConfig(payload);
    if (!config) {
      showChartError(node, '图表配置无效：需要 type、labels 与 datasets。');
      continue;
    }

    const canvas = document.createElement('canvas');
    node.textContent = '';
    node.append(canvas);
    try {
      new Chart(canvas, config as unknown as ChartConfiguration);
      node.dataset.chartHydrated = '1';
    } catch (error) {
      showChartError(node, `图表渲染失败：${error instanceof Error ? error.message : String(error)}`);
    }
  }
}
