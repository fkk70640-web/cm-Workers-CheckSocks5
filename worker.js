export default {
async fetch(request) {
console.log('check health probe', request.url);
return Response.json({ ok: true, service: 'check', probe: true });
}
};
