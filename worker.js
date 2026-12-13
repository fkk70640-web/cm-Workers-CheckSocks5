const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let handlerPromise;
function loadHandler() {
if (!handlerPromise) handlerPromise = import('./_worker.js').then((m) => m.default);
return handlerPromise;
}
export default {
async fetch(request, env, ctx) {
const idempotent = request.method === 'GET' || request.method === 'HEAD';
const maxAttempts = idempotent ? 3 : 1;
let lastError;
for (let attempt = 1; attempt <= maxAttempts; attempt++) {
try {
const handler = await loadHandler();
const response = await handler.fetch(request.clone(), env, ctx);
if (response.status < 500 || attempt === maxAttempts) return response;
console.error('check handler returned 5xx, retrying', { attempt, status: response.status, url: request.url });
} catch (error) {
lastError = error;
console.error('check handler threw, retrying', { attempt, url: request.url, error: String(error?.stack || error) });
if (attempt === maxAttempts) break;
}
await sleep(200 * attempt);
}
return Response.json({ ok: false, error: 'Service temporarily unavailable, please retry.', detail: String(lastError?.stack || lastError || 'upstream 5xx').slice(0, 2000) }, { status: 503, headers: { 'Retry-After': '2', 'Cache-Control': 'no-store' } });
}
};
