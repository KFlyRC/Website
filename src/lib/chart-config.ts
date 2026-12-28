const CHART_TYPES = new Set(['bar', 'line', 'pie', 'doughnut', 'polarArea', 'radar']);
const PALETTE = ['#e5483f', '#c9d6e6', '#e7b267', '#7aa8c7', '#7fc8a9', '#d9b8a3'];
const FONT = 'Inter, "Noto Sans SC", "Microsoft YaHei", sans-serif';
const MONO = '"JetBrains Mono", ui-monospace, monospace';

type DatasetInput = Record<string, unknown>;

export function buildMarkdownChartConfig(input: unknown): Record<string, unknown> | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const raw = input as Record<string, unknown>;
  const type = typeof raw.type === 'string' && CHART_TYPES.has(raw.type) ? raw.type : 'bar';
  const labels = Array.isArray(raw.labels) ? raw.labels.map((value) => String(value)) : [];
  if (labels.length === 0) return null;

  const datasetsInput = Array.isArray(raw.datasets)
    ? raw.datasets.filter(
        (item): item is DatasetInput => Boolean(item) && typeof item === 'object' && !Array.isArray(item),
      )
    : [];
  if (datasetsInput.length === 0) return null;

  const circular = type === 'pie' || type === 'doughnut' || type === 'polarArea';
  const cartesian = type === 'bar' || type === 'line';

  const datasets = datasetsInput.map((dataset, index) => {
    const data = Array.isArray(dataset.data)
      ? dataset.data.map((value) => {
          const number = Number(value);
          return Number.isFinite(number) ? number : 0;
        })
      : [];
    const color = PALETTE[index % PALETTE.length];

    if (circular) {
      return {
        ...dataset,
        data,
        backgroundColor:
          dataset.backgroundColor ?? data.map((_, itemIndex) => PALETTE[(index + itemIndex) % PALETTE.length]),
        borderColor: dataset.borderColor ?? '#07090b',
        borderWidth: dataset.borderWidth ?? 2,
      };
    }

    return {
      ...dataset,
      data,
      backgroundColor:
        dataset.backgroundColor ?? (type === 'line' ? 'transparent' : `${color}cc`),
      borderColor: dataset.borderColor ?? color,
      borderWidth: dataset.borderWidth ?? 2,
      tension: dataset.tension ?? (type === 'line' ? 0.35 : 0.25),
      fill: dataset.fill ?? false,
    };
  });

  const title = typeof raw.title === 'string' ? raw.title.trim() : '';

  return {
    type,
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: circular ? 'nearest' : 'index', intersect: false },
      plugins: {
        legend: {
          display: circular || datasets.length > 1,
          position: 'bottom',
          labels: {
            color: '#a7adb5',
            usePointStyle: true,
            boxWidth: 8,
            boxHeight: 8,
            padding: 16,
            font: { size: 11, family: FONT },
          },
        },
        title: title
          ? {
              display: true,
              text: title,
              color: '#ffffff',
              padding: { top: 4, bottom: 14 },
              font: { size: 14, weight: 600, family: FONT },
            }
          : { display: false },
      },
      scales: cartesian
        ? {
            x: {
              ticks: { color: '#70777f', font: { size: 10, family: MONO } },
              grid: { color: 'rgba(255,255,255,0.06)' },
              border: { display: false },
            },
            y: {
              beginAtZero: true,
              ticks: { color: '#70777f', font: { size: 10, family: MONO } },
              grid: { color: 'rgba(255,255,255,0.06)' },
              border: { display: false },
            },
          }
        : undefined,
    },
  };
}
