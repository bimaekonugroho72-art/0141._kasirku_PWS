exports.fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
exports.wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);
exports.id = (v) => (/^[1-9]\d{0,8}$/.test(String(v)) ? Number(v) : exports.fail(400, 'ID tidak valid'));
exports.text = (v, label) => (typeof v === 'string' && v.trim() ? v.trim() : exports.fail(400, `${label} wajib diisi`));
