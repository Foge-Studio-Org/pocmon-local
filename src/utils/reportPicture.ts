import { LOGO, LOGO_TRANSFORM } from '../components/LoadingScreen';
import { ICONS } from '../components/ui/icons';
import { currencySymbol, formatDate, formatINR, formatLongDate, parseISODate, todayISO } from './format';
import type { Report, Trend } from './report';
import { axisTop } from './report';

/** Drawn at 420 wide and saved at three times that, so it stays sharp when shared. */
const WIDTH = 420;
const SCALE = 3;
const PAD = 28;
const INNER = WIDTH - PAD * 2;
const HEADER = 136;
const PLOT = 130;
const ROW = 50;

// The picture is always light, whatever the app's theme, so it also prints well.
const BLUE = '#0a5cff';
const INK = '#0b1b46';
const MUTED = '#4c5a86';
const LINE = '#d9e2f7';
const FONT = '"Anek Latin Variable", "Segoe UI", sans-serif';

const CATEGORY_ICONS: Record<string, string> = {
  Food: 'bowl',
  Travel: 'bus',
  Stationery: 'notebook',
  Entertainment: 'ticket',
};

const TREND_TITLE: Record<Trend['unit'], string> = {
  day: 'Spending by day',
  week: 'Spending by week',
  month: 'Spending by month',
  year: 'Spending by year',
};

function barLabel(iso: string, unit: Trend['unit']): string {
  const date = parseISODate(iso);
  if (!date) return iso;
  if (unit === 'year') return String(date.getFullYear());
  return new Intl.DateTimeFormat(
    'en-IN',
    unit === 'month' ? { month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' },
  ).format(date);
}

function axisLabel(value: number, top: number): string {
  if (top < 10_000) return formatINR(value);
  const short = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(value);
  return `${currencySymbol()}${short}`;
}

/** Draw the report on the canvas. Resolves to false if `cancelled` says a newer one took over. */
export async function drawReport(
  canvas: HTMLCanvasElement,
  report: Report,
  period: string,
  cancelled: () => boolean,
): Promise<boolean> {
  // A canvas does not wait for web fonts, and the rupee sign is in a separate font file.
  const sample = `Pocmon ${currencySymbol()}`;
  await Promise.all([400, 600].map((w) => document.fonts.load(`${w} 20px ${FONT}`, sample))).catch(() => undefined);
  const ctx = canvas.getContext('2d');
  if (cancelled() || !ctx) return false;

  const showTrend = report.spent > 0 && report.trend.bars.length > 1;
  const trendHeight = showTrend ? PLOT + 104 : 0;
  const categoryHeight = report.categories.length > 0 ? 44 + report.categories.length * ROW : 0;
  const height = HEADER + 250 + trendHeight + categoryHeight + 52;
  canvas.width = WIDTH * SCALE;
  canvas.height = height * SCALE;
  ctx.scale(SCALE, SCALE);

  const text = (
    value: string,
    x: number,
    y: number,
    size: number,
    { weight = 400, color = INK, align = 'left' as CanvasTextAlign, max = INNER } = {},
  ): void => {
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.font = `${weight} ${size}px ${FONT}`;
    const width = ctx.measureText(value).width;
    // Very long amounts get smaller instead of running off the picture.
    if (width > max) ctx.font = `${weight} ${(size * max) / width}px ${FONT}`;
    ctx.fillText(value, x, y);
  };

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, WIDTH, height);

  // Header
  ctx.fillStyle = BLUE;
  ctx.fillRect(0, 0, WIDTH, HEADER);
  const mark = new Path2D();
  mark.addPath(new Path2D(LOGO), new DOMMatrix(LOGO_TRANSFORM.replace(/scale\(0\.1\)/, 'scale(0.1,0.1)')));
  ctx.save();
  ctx.translate(PAD - 3, 20);
  ctx.scale(24 / 1276, 24 / 1276);
  ctx.fillStyle = '#ffffff';
  ctx.fill(mark);
  ctx.restore();
  text('Pocmon', PAD + 28, 38, 17, { weight: 600, color: '#ffffff' });
  text(period, PAD, 88, 32, { weight: 600, color: '#ffffff' });
  const range = report.from === report.to ? formatLongDate(report.from) : `${formatDate(report.from)} to ${formatDate(report.to)}`;
  text(range, PAD, 112, 15, { color: '#ffffff' });

  // Totals
  let y = HEADER + 38;
  text('Money spent', PAD, y, 15, { color: MUTED });
  text(formatINR(report.spent), PAD, y + 50, 52, { weight: 600 });
  y += 88;
  const half = INNER / 2;
  const figures: [string, string][] = [
    ['Money received', formatINR(report.received)],
    ['Received minus spent', formatINR(report.received - report.spent)],
    ['Average spent per day', formatINR(report.spent / report.days)],
    ['Days without spending', `${report.noSpendDays} of ${report.days}`],
  ];
  figures.forEach(([label, value], i) => {
    const x = PAD + (i % 2) * half;
    const top = y + Math.floor(i / 2) * 58;
    text(label, x, top, 14, { color: MUTED, max: half - 12 });
    text(value, x, top + 24, 21, { weight: 600, max: half - 12 });
  });
  y = HEADER + 250;

  // Spending over time
  if (showTrend) {
    const { unit, bars } = report.trend;
    text(TREND_TITLE[unit], PAD, y + 14, 18, { weight: 600 });
    const peak = bars.reduce((best, bar) => (bar.spent > best.spent ? bar : best));
    const top = axisTop(peak.spent);
    const plotTop = y + 50;
    const base = plotTop + PLOT;
    const left = PAD + 52;
    const right = WIDTH - PAD;
    for (const share of [0, 0.5, 1]) {
      const lineY = base - share * PLOT;
      ctx.fillStyle = LINE;
      ctx.fillRect(left, lineY - 0.5, right - left, 1);
      text(axisLabel(top * share, top), left - 8, lineY + 4, 12, { color: MUTED, align: 'right', max: 46 });
    }
    const slot = (right - left) / bars.length;
    const thick = Math.min(24, Math.max(slot - 2, slot * 0.6));
    bars.forEach((bar, i) => {
      if (bar.spent <= 0) return;
      const tall = Math.max(1, (bar.spent / top) * PLOT);
      const x = left + i * slot + (slot - thick) / 2;
      const round = Math.min(4, thick / 2, tall);
      ctx.fillStyle = BLUE;
      ctx.beginPath();
      ctx.roundRect(x, base - tall, thick, tall, [round, round, 0, 0]);
      ctx.fill();
      if (bar !== peak) return;
      const label = formatINR(bar.spent);
      ctx.font = `600 13px ${FONT}`;
      const reach = ctx.measureText(label).width / 2;
      const middle = Math.min(right - reach, Math.max(left + reach, x + thick / 2));
      // Clears the gridline behind the label.
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(middle - reach - 3, base - tall - 18, reach * 2 + 6, 16);
      text(label, middle, base - tall - 6, 13, { weight: 600, align: 'center' });
    });
    text(barLabel(bars[0].from, unit), left, base + 20, 12, { color: MUTED });
    text(barLabel(report.to, unit), right, base + 20, 12, { color: MUTED, align: 'right' });
    y += trendHeight;
  }

  // Spending by category
  if (report.categories.length > 0) {
    text('Spending by category', PAD, y + 14, 18, { weight: 600 });
    y += 44;
    const most = report.categories[0].total;
    for (const { category, total, percent } of report.categories) {
      const icon = ICONS[CATEGORY_ICONS[category] ?? 'purse'];
      ctx.save();
      ctx.translate(PAD, y);
      ctx.scale(26 / 24, 26 / 24);
      ctx.strokeStyle = BLUE;
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke(new Path2D(icon.d));
      if (icon.dot) {
        ctx.fillStyle = BLUE;
        ctx.beginPath();
        ctx.arc(...icon.dot, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      const left = PAD + 40;
      const room = INNER - 40;
      const share = percent < 1 ? 'under 1%' : `${Math.round(percent)}%`;
      text(`${category}, ${share}`, left, y + 11, 15, { max: room * 0.62 });
      text(formatINR(total), WIDTH - PAD, y + 11, 15, { weight: 600, align: 'right', max: room * 0.36 });
      ctx.fillStyle = BLUE;
      ctx.beginPath();
      const long = Math.max(2, (total / most) * room);
      ctx.roundRect(left, y + 19, long, 9, [0, Math.min(4, long), Math.min(4, long), 0]);
      ctx.fill();
      y += ROW;
    }
  }

  text(`Made with Pocmon on ${formatDate(todayISO())}`, PAD, height - 22, 12, { color: MUTED });
  return true;
}
