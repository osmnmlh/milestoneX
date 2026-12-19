// Browser-safe: no API key or platform service token is required or accepted.
export class ReviewApiError extends Error {
  constructor(status, code) {
    super(code);
    this.name = 'ReviewApiError';
    this.status = status;
    this.code = code;
  }
}
export function createAIClient(baseUrl, fetchFn = fetch) {
  const base = baseUrl.replace(/\/+$/, '');
  async function request(path, body) {
    let response, data;
    try {
      response = await fetchFn(base + path, {
        method: body === undefined ? 'GET' : 'POST', credentials: 'omit',
        ...(body === undefined ? {} : { headers: {'Content-Type':'application/json'}, body: JSON.stringify(body) }),
        signal: AbortSignal.timeout(10000), cache: 'no-store'
      });
      data = await response.json();
    } catch { throw new ReviewApiError(0,'SERVICE_UNAVAILABLE'); }
    if (!response.ok) throw new ReviewApiError(response.status,data?.error ?? 'SERVICE_UNAVAILABLE');
    return data;
  }
  return {
    async getReview({project,milestone,evidenceUrl}) {
      const query = new URLSearchParams({project,milestone:String(milestone),evidenceUrl});
      try { return await request('/public/review?' + query); }
      catch (e) { if (e.status === 404 && e.code === 'REPORT_NOT_FOUND') return null; throw e; }
    },
    suggestAllocation: input => request('/public/allocations', input),
    quoteExit: input => request('/public/exit-quote', input)
  };
}
