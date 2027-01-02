import fs from 'node:fs';
import path from 'node:path';

const CSV_HEADERS = [
  'ID',
  'Submitted At',
  'Name',
  'Email / WhatsApp',
  'Service',
  'Budget',
  'Brief',
  'Status',
  'Synced To Sheet',
];

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function rowToCsvLine(lead) {
  return [
    lead.id,
    lead.submittedAt,
    lead.name,
    lead.contact,
    lead.service,
    lead.budget,
    lead.brief,
    lead.status || 'New',
    lead.syncedToSheet ? 'Yes' : 'No',
  ]
    .map(escapeCsvCell)
    .join(',');
}

function parseCsvRows(content) {
  const cleaned = content.replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    const next = cleaned[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i++;
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

function readLeadsFromFile(csvPath) {
  if (!fs.existsSync(csvPath)) return [];
  const raw = fs.readFileSync(csvPath, 'utf8');
  const rows = parseCsvRows(raw);
  if (rows.length <= 1) return [];

  return rows.slice(1).map((cols) => ({
    id: cols[0] || '',
    submittedAt: cols[1] || '',
    name: cols[2] || '',
    contact: cols[3] || '',
    service: cols[4] || '',
    budget: cols[5] || '',
    brief: cols[6] || '',
    status: cols[7] === 'Contacted' || cols[7] === 'Won' ? cols[7] : 'New',
    syncedToSheet: cols[8] === 'Yes',
    savedToCsv: true,
  }));
}

function writeLeadsToFile(csvPath, leads) {
  fs.mkdirSync(path.dirname(csvPath), { recursive: true });
  const headerLine = CSV_HEADERS.map(escapeCsvCell).join(',');
  const lines = [headerLine, ...leads.map(rowToCsvLine)];
  // UTF-8 BOM so Microsoft Excel & Apple Numbers open Rs. / Sinhala / Tamil cleanly
  fs.writeFileSync(csvPath, `\uFEFF${lines.join('\r\n')}\r\n`, 'utf8');
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1024 * 1024) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

export function leadsCsvPlugin() {
  return {
    name: 'nutzycraft-leads-csv',
    configureServer(server) {
      const csvPath = path.resolve(server.config.root, 'leads/project-briefs.csv');

      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/__leads/')) {
          return next();
        }

        try {
          if (req.url === '/__leads/list' && req.method === 'GET') {
            const leads = readLeadsFromFile(csvPath);
            return sendJson(res, 200, {
              ok: true,
              filePath: 'leads/project-briefs.csv',
              leads: leads.reverse(),
            });
          }

          if (req.url === '/__leads/save' && req.method === 'POST') {
            const lead = await readJsonBody(req);
            const existing = readLeadsFromFile(csvPath);
            const normalized = {
              id: String(lead.id || `NC-${Date.now()}`),
              submittedAt: String(lead.submittedAt || new Date().toISOString()),
              name: String(lead.name || '').trim(),
              contact: String(lead.contact || '').trim(),
              service: String(lead.service || 'Website').trim(),
              budget: String(lead.budget || '').trim(),
              brief: String(lead.brief || '').trim(),
              status: lead.status === 'Contacted' || lead.status === 'Won' ? lead.status : 'New',
              syncedToSheet: Boolean(lead.syncedToSheet),
              savedToCsv: true,
            };
            const filtered = existing.filter((item) => item.id !== normalized.id);
            filtered.push(normalized);
            writeLeadsToFile(csvPath, filtered);
            return sendJson(res, 200, {
              ok: true,
              filePath: 'leads/project-briefs.csv',
              lead: normalized,
            });
          }

          if (req.url === '/__leads/status' && req.method === 'POST') {
            const { id, status } = await readJsonBody(req);
            const existing = readLeadsFromFile(csvPath);
            const updated = existing.map((item) =>
              item.id === id ? { ...item, status } : item,
            );
            writeLeadsToFile(csvPath, updated);
            return sendJson(res, 200, { ok: true });
          }

          if (req.url === '/__leads/delete' && req.method === 'POST') {
            const { id } = await readJsonBody(req);
            const existing = readLeadsFromFile(csvPath);
            const filtered = existing.filter((item) => item.id !== id);
            writeLeadsToFile(csvPath, filtered);
            return sendJson(res, 200, { ok: true });
          }

          return sendJson(res, 404, { ok: false, error: 'Unknown leads endpoint' });
        } catch (err) {
          return sendJson(res, 500, {
            ok: false,
            error: err instanceof Error ? err.message : 'Failed to process lead',
          });
        }
      });
    },
  };
}
