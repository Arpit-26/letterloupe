import type { APIRoute } from 'astro';
import { getEnableWordStats } from '../lib/word-engine/stats';

function csvCell(value: string | number): string {
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export const GET: APIRoute = async () => {
  const stats = await getEnableWordStats();
  const header = [
    'length',
    'words',
    'share_percent',
    'top_first_letters',
    'top_first_count',
    'top_last_letters',
    'top_last_count',
  ].join(',');

  const rows = stats.lengthRows.map((row) =>
    [
      csvCell(row.length),
      csvCell(row.count),
      csvCell(row.pctOfTotal),
      csvCell(row.topFirstLetters.join(', ')),
      csvCell(row.topFirstCount),
      csvCell(row.topLastLetters.join(', ')),
      csvCell(row.topLastCount),
    ].join(',')
  );

  const csv = [header, ...rows].join('\n') + '\n';

  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
    },
  });
};
