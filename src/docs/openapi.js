const S = { type: 'string' }, I = { type: 'integer' };
const obj = (p) => ({ type: 'object', properties: p });
const paths = {};
function add(method, path, tag, body, out = obj({ message: S }), { open, query = [] } = {}) {
  const params = query.map((name) => ({ in: 'query', name, schema: S }));
  if (path.includes('{id}')) params.push({ in: 'path', name: 'id', required: true, schema: I });
  (paths[path] ||= {})[method] = {
    tags: [tag], parameters: params, security: open ? [] : path === '/chat' ? [{ bearer: [] }, { apiKey: [] }] : [{ bearer: [] }],
    ...(body && { requestBody: { required: true, content: { 'application/json': { schema: obj(body) } } } }),
    responses: {
      [method === 'post' && !/login|refresh|logout|chat/.test(path) ? 201 : 200]: { description: 'Berhasil', content: { 'application/json': { schema: out } } },
      400: { description: 'Input tidak valid' }, 401: { description: 'Belum login' }, 403: { description: 'Ditolak' }, 404: { description: 'Tidak ditemukan' },
    },
  };
}
const tokens = obj({ accessToken: S, refreshToken: S });
const open = { open: true };
add('post', '/auth/register', 'Auth', { name: S, username: S, password: S }, tokens, open);
add('post', '/auth/login', 'Auth', { username: S, password: S }, tokens, open);
add('post', '/auth/refresh', 'Auth', { refreshToken: S }, tokens, open);
add('post', '/auth/logout', 'Auth', { refreshToken: S }, undefined, open);
add('post', '/keys', 'API Key', null, obj({ apiKey: S }));
add('post', '/chat', 'Chatbot', { message: S }, obj({ reply: S }));
const item = { type: 'array', items: obj({ productId: I, qty: I }) };
const resources = {
  categories: [{ name: S, description: S }], customers: [{ name: S, phone: S, address: S }],
  products: [{ name: S, price: I, stock: I, categoryId: I }],
  users: [{ name: S, username: S, password: S, role: S }],
  transactions: [{ customerId: I, paymentMethod: S, note: S, items: item }, { customerId: I, paymentMethod: S, note: S }],
};
for (const [name, [body, edit = body]] of Object.entries(resources)) {
  const out = obj({ id: I, ...body });
  add('get', `/${name}`, name, null, { type: 'array', items: out }, { query: name === 'products' ? ['q', 'categoryId'] : ['q'] });
  add('post', `/${name}`, name, body, out);
  add('put', `/${name}/{id}`, name, edit, out);
  add('delete', `/${name}/{id}`, name);
}
add('get', '/transactions/{id}', 'transactions', null, obj({ id: I, total: I, items: item }));
module.exports = {
  openapi: '3.0.3', info: { title: 'KasirKu API', version: '2.0.0' }, servers: [{ url: '/api' }],
  components: { securitySchemes: { bearer: { type: 'http', scheme: 'bearer' }, apiKey: { type: 'apiKey', in: 'header', name: 'x-api-key' } } },
  paths,
};
