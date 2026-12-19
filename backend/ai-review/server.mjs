import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { timingSafeEqual } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { generateReport, askModel, hashBytes, ReviewError } from './review.mjs';
import { suggestAllocation } from './allocation.mjs';
import { quoteExit } from './exit-quote.mjs';

const maxBody = 16_384;
const respond = (res, status, body) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(JSON.stringify(body));
};
function authorized(req, token) {
  if (!token) return false;
  const actual = Buffer.from(req.headers.authorization ?? '');
  const expected = Buffer.from('Bearer ' + token);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
async function readBody(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBody) throw new ReviewError(413, 'BODY_TOO_LARGE');
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw new ReviewError(400, 'INVALID_JSON'); }
}
export function createReviewServer({ token, directory, generate, modelName, maxConcurrent = 2 }) {
  let active = 0;
  return createServer(async (req,res) => {
    try {
      const path = new URL(req.url, 'http://localhost').pathname;
      if (req.method === 'GET' && path === '/health') return respond(res, 200, { ok: true });
      if (!authorized(req, token)) return respond(res, 401, { error: 'UNAUTHORIZED' });
      if (req.method === 'POST' && path === '/exit-quote') {
        if (!req.headers['content-type']?.startsWith('application/json')) return respond(res,415,{error:'JSON_REQUIRED'});
        return respond(res,200,quoteExit(await readBody(req)));
      }
      if (req.method === 'POST' && path === '/allocations') {
        if (!req.headers['content-type']?.startsWith('application/json')) return respond(res,415,{error:'JSON_REQUIRED'});
        return respond(res,200,suggestAllocation(await readBody(req)));
      }
      if (req.method === 'POST' && path === '/reviews') {
        if (!req.headers['content-type']?.startsWith('application/json')) return respond(res,415,{error:'JSON_REQUIRED'});
        if (active >= maxConcurrent) return respond(res, 429, { error: 'BUSY' });
        active++;
        try {
          const report = await generate(await readBody(req));
          await mkdir(directory, { recursive: true, mode: 0o700 });
          const file = resolve(directory, report.hash + '.json');
          try { await writeFile(file, report.bytes, { flag: 'wx', mode: 0o600 }); }
          catch (e) {
            if (e.code !== 'EEXIST' || await readFile(file, 'utf8') !== report.bytes) throw e;
          }
          return respond(res, 201, { hash: report.hash, hashAlgorithm: 'sha256', model: modelName, report: report.report, canonicalJson: report.bytes });
        } finally { active--; }
      }
      const match = /^\/reviews\/(0x[0-9a-f]{64})$/.exec(path);
      if (req.method === 'GET' && match) {
        let bytes;
        try { bytes = await readFile(resolve(directory, match[1] + '.json'), 'utf8'); }
        catch (e) { if (e.code === 'ENOENT') return respond(res,404,{error:'REPORT_NOT_FOUND'}); throw e; }
        if (hashBytes(bytes) !== match[1]) return respond(res,500,{error:'REPORT_INTEGRITY_FAILED'});
        return respond(res,200,{hash:match[1],hashAlgorithm:'sha256',report:JSON.parse(bytes),canonicalJson:bytes});
      }
      return respond(res,404,{error:'NOT_FOUND'});
    } catch (e) {
      return respond(res,e instanceof ReviewError ? e.status : 500,{error:e instanceof ReviewError ? e.code : 'INTERNAL_ERROR'});
    }
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { REVIEW_SERVICE_TOKEN: token, OPENAI_API_KEY: apiKey, OPENAI_MODEL: model = '', PORT = '8787', REPORT_DIR = './reports' } = process.env;
  if (!token || token.length < 32 || !apiKey || !model) {
    console.error('Set REVIEW_SERVICE_TOKEN (>=32 chars), OPENAI_API_KEY and OPENAI_MODEL server-side.');
    process.exit(1);
  }
  const server = createReviewServer({ token, directory: resolve(REPORT_DIR), modelName: model,
    generate: raw => generateReport(raw, { modelName: model, modelProvider: payload => askModel(payload,{apiKey,model}) }) });
  server.listen(Number(PORT), '127.0.0.1', () => console.log('AI review service listening on localhost:' + PORT));
}
