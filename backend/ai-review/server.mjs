import { createServer } from 'node:http';
import { mkdir, readFile, writeFile, link, unlink } from 'node:fs/promises';
import { resolve } from 'node:path';
import { timingSafeEqual, randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { generateReport, askModel, hashBytes, ReviewError, validateInput } from './review.mjs';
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
// Publish files atomically; a reader never observes a partial write.
async function writeOnce(file, bytes) {
  const temp = file + '.' + randomUUID() + '.tmp';
  try {
    await writeFile(temp, bytes, { flag: 'wx', mode: 0o600 });
    try { await link(temp, file); return true; }
    catch (e) { if (e.code === 'EEXIST') return false; throw e; }
  } finally { await unlink(temp).catch(e => { if (e.code !== 'ENOENT') throw e; }); }
}
const contextKey = input => hashBytes(JSON.stringify([input.project, input.milestone, input.evidenceUrl.toLowerCase()]));
async function getReport(directory, hash) {
  let bytes;
  try { bytes = await readFile(resolve(directory, hash + '.json'), 'utf8'); }
  catch (e) { if (e.code === 'ENOENT') throw new ReviewError(404, 'REPORT_NOT_FOUND'); throw e; }
  if (hashBytes(bytes) !== hash) throw new ReviewError(500, 'REPORT_INTEGRITY_FAILED');
  const report = JSON.parse(bytes);
  return { hash, hashAlgorithm: 'sha256', model: report.model, report, canonicalJson: bytes };
}
async function getPublished(directory, input) {
  let hash;
  try { hash = await readFile(resolve(directory, 'context-' + contextKey(input)), 'utf8'); }
  catch (e) { if (e.code === 'ENOENT') throw new ReviewError(404, 'REPORT_NOT_FOUND'); throw e; }
  if (!/^0x[0-9a-f]{64}$/.test(hash)) throw new ReviewError(500, 'REPORT_INTEGRITY_FAILED');
  let result;
  try { result = await getReport(directory, hash); }
  catch (e) { if (e instanceof ReviewError && e.code === 'REPORT_NOT_FOUND') throw new ReviewError(500, 'REPORT_INTEGRITY_FAILED'); throw e; }
  if (contextKey(result.report) !== contextKey(input)) throw new ReviewError(500, 'REPORT_INTEGRITY_FAILED');
  return result;
}
function sameCriteria(input, result) {
  if (JSON.stringify(input.criteria) !== JSON.stringify(result.report.findings.map(f => f.criterion)))
    throw new ReviewError(409, 'REPORT_ALREADY_PUBLISHED');
  return result;
}
export function createReviewServer({ token, directory, generate, maxConcurrent = 2, allowedOrigins = [] }) {
  let active = 0;
  const publishing = new Set();
  return createServer(async (req,res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      const path = url.pathname;
      const publicPaths = { '/public/review': 'GET', '/public/allocations': 'POST', '/public/exit-quote': 'POST' };
      const publicMethod = Object.hasOwn(publicPaths, path) ? publicPaths[path] : null;
      if (publicMethod) {
        const origin = req.headers.origin;
        res.setHeader('Vary', 'Origin');
        if (origin && !allowedOrigins.includes(origin)) return respond(res,403,{error:'ORIGIN_NOT_ALLOWED'});
        if (origin) res.setHeader('Access-Control-Allow-Origin', origin);
        if (req.method === 'OPTIONS') {
          res.setHeader('Access-Control-Allow-Methods', publicMethod);
          res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
          res.writeHead(204); return res.end();
        }
        if (req.method !== publicMethod) return respond(res,405,{error:'METHOD_NOT_ALLOWED'});
      }
      if (req.method === 'GET' && path === '/health') return respond(res, 200, { ok: true });
      if (!publicMethod && !authorized(req, token)) return respond(res, 401, { error: 'UNAUTHORIZED' });
      if (req.method === 'GET' && path === '/public/review') {
        const rawMilestone = url.searchParams.get('milestone');
        const input = validateInput({
          project: url.searchParams.get('project'),
          milestone: rawMilestone !== null && /^(0|[1-9][0-9]*)$/.test(rawMilestone) ? Number(rawMilestone) : -1,
          evidenceUrl: url.searchParams.get('evidenceUrl'), criteria: ['lookup']
        });
        return respond(res,200,await getPublished(directory,input));
      }
      if (req.method === 'POST' && ['/exit-quote','/public/exit-quote','/allocations','/public/allocations','/reviews'].includes(path)) {
        if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json')
          return respond(res,415,{error:'JSON_REQUIRED'});
        if (path.endsWith('/exit-quote')) return respond(res,200,quoteExit(await readBody(req)));
        if (path.endsWith('/allocations')) return respond(res,200,suggestAllocation(await readBody(req)));
        if (active >= maxConcurrent) return respond(res,429,{error:'BUSY'});
        active++;
        let key;
        let locked = false;
        try {
          const input = validateInput(await readBody(req));
          key = contextKey(input);
          try { return respond(res,200,sameCriteria(input,await getPublished(directory,input))); }
          catch (e) { if (!(e instanceof ReviewError && e.code === 'REPORT_NOT_FOUND')) throw e; }
          if (publishing.has(key)) return respond(res,409,{error:'REVIEW_IN_PROGRESS'});
          publishing.add(key); locked = true;
          const report = await generate(input);
          await mkdir(directory, { recursive: true, mode: 0o700 });
          const file = resolve(directory, report.hash + '.json');
          if (!(await writeOnce(file,report.bytes)) && await readFile(file,'utf8') !== report.bytes)
            throw new ReviewError(500,'REPORT_INTEGRITY_FAILED');
          const published = await writeOnce(resolve(directory,'context-'+key),report.hash);
          return respond(res,published ? 201 : 200,sameCriteria(input,await getPublished(directory,input)));
        } finally { if (locked) publishing.delete(key); active--; }
      }
      const match = /^\/reviews\/(0x[0-9a-f]{64})$/.exec(path);
      if (req.method === 'GET' && match) return respond(res,200,await getReport(directory,match[1]));
      return respond(res,404,{error:'NOT_FOUND'});
    } catch (e) {
      return respond(res,e instanceof ReviewError ? e.status : 500,{error:e instanceof ReviewError ? e.code : 'INTERNAL_ERROR'});
    }
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { REVIEW_SERVICE_TOKEN: token, GEMINI_API_KEY: apiKey, GEMINI_MODEL: model = 'gemini-3.5-flash-lite', PORT = '8787', HOST = '127.0.0.1', REPORT_DIR = './reports', FRONTEND_ORIGINS = 'http://localhost:3000,http://127.0.0.1:3000' } = process.env;
  if (!token || token.length < 32 || !apiKey || !model) {
    console.error('Set REVIEW_SERVICE_TOKEN (>=32 chars), GEMINI_API_KEY and GEMINI_MODEL server-side.');
    process.exit(1);
  }
  const server = createReviewServer({ token, directory: resolve(REPORT_DIR), allowedOrigins: FRONTEND_ORIGINS.split(',').map(s => s.trim()).filter(Boolean),
    generate: raw => generateReport(raw, { modelName: model, modelProvider: payload => askModel(payload,{apiKey,model}) }) });
  server.listen(Number(PORT), HOST, () => console.log('AI review service listening on ' + HOST + ':' + PORT));
}
