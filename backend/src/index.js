const http = require('http');
const { URL } = require('url');
const db = require('./db');

const PORT = 3000;

function send(res, code, data, status = 200) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
  });
  res.end(JSON.stringify({ code, message: code === 0 ? 'ok' : 'error', data }));
}

function parseBody(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', c => raw += c);
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); }
      catch { resolve({}); }
    });
  });
}

function makeToken(userId) { return `u_${userId}_${Date.now()}`; }
function parseToken(req) {
  const auth = req.headers.authorization || '';
  const token = auth.replace('Bearer ', '');
  if (!token.startsWith('u_')) return null;
  const id = Number(token.split('_')[1]);
  return Number.isFinite(id) ? id : null;
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 0, true);

  const url = new URL(req.url, `http://${req.headers.host}`);
  const path = url.pathname;

  if (req.method === 'POST' && path === '/api/v1/auth/wx-login') {
    const body = await parseBody(req);
    const user = {
      id: db.newId(db.users),
      openid: db.newOpenId(),
      nickname: body.nickname || '微信用户',
      avatar: body.avatar || '',
      createdAt: new Date().toISOString()
    };
    db.users.push(user);
    return send(res, 0, { token: makeToken(user.id), user: { id: user.id, nickname: user.nickname, avatar: user.avatar } });
  }

  if (req.method === 'GET' && path === '/api/v1/menu') {
    const categories = db.categories.filter(c => c.status === 1).map(c => ({
      id: c.id,
      name: c.name,
      products: db.products.filter(p => p.categoryId === c.id && p.status === 1)
    }));
    return send(res, 0, { store: { name: '示例餐厅', isOpen: true, notice: '欢迎光临' }, categories });
  }

  const userId = parseToken(req);
  if (path.startsWith('/api/v1/orders') || path.startsWith('/api/v1/pay')) {
    if (!userId) return send(res, 1002, null, 401);
  }

  if (req.method === 'POST' && path === '/api/v1/orders') {
    const { tableNo, items = [], remark = '' } = await parseBody(req);
    if (!tableNo || !items.length) return send(res, 1001, null, 400);
    let total = 0;
    const resolvedItems = [];
    for (const it of items) {
      const p = db.products.find(x => x.id === it.productId && x.status === 1);
      const q = Number(it.quantity || 0);
      if (!p || q <= 0) return send(res, 2001, null, 400);
      const amount = p.price * q;
      total += amount;
      resolvedItems.push({ productId: p.id, productName: p.name, productPrice: p.price, quantity: q, amount });
    }
    const order = {
      id: db.newId(db.orders), orderNo: db.makeOrderNo(), userId,
      totalAmount: total, payAmount: total, status: 0, payStatus: 0,
      tableNo, remark, createdAt: new Date().toISOString(), paidAt: null
    };
    db.orders.push(order);
    resolvedItems.forEach(i => db.orderItems.push({ id: db.newId(db.orderItems), orderId: order.id, ...i }));
    return send(res, 0, { orderId: order.id, orderNo: order.orderNo, totalAmount: total, payAmount: total, status: 0 });
  }

  if (req.method === 'GET' && path === '/api/v1/orders') {
    const status = url.searchParams.get('status');
    let list = db.orders.filter(o => o.userId === userId);
    if (status !== null && status !== '') list = list.filter(o => String(o.status) === status);
    return send(res, 0, { list: list.sort((a,b)=>b.id-a.id), total: list.length });
  }

  const detailMatch = path.match(/^\/api\/v1\/orders\/(\d+)$/);
  if (req.method === 'GET' && detailMatch) {
    const id = Number(detailMatch[1]);
    const order = db.orders.find(o => o.id === id && o.userId === userId);
    if (!order) return send(res, 2002, null, 404);
    const items = db.orderItems.filter(i => i.orderId === id);
    return send(res, 0, { ...order, items });
  }

  const cancelMatch = path.match(/^\/api\/v1\/orders\/(\d+)\/cancel$/);
  if (req.method === 'POST' && cancelMatch) {
    const id = Number(cancelMatch[1]);
    const order = db.orders.find(o => o.id === id && o.userId === userId);
    if (!order) return send(res, 2002, null, 404);
    if (order.status !== 0) return send(res, 2003, null, 400);
    order.status = 3;
    return send(res, 0, true);
  }

  if (req.method === 'POST' && path === '/api/v1/pay/wx') {
    const { orderId } = await parseBody(req);
    const order = db.orders.find(o => o.id === Number(orderId) && o.userId === userId);
    if (!order) return send(res, 2002, null, 404);
    return send(res, 0, { timeStamp: `${Math.floor(Date.now()/1000)}`, nonceStr: 'mock_nonce', package: `prepay_id=mock_${order.id}`, signType: 'RSA', paySign: 'mock_sign' });
  }

  if (req.method === 'POST' && path === '/api/v1/pay/mock-success') {
    const { orderId } = await parseBody(req);
    const order = db.orders.find(o => o.id === Number(orderId) && o.userId === userId);
    if (!order) return send(res, 2002, null, 404);
    order.payStatus = 1; order.status = 1; order.paidAt = new Date().toISOString();
    return send(res, 0, true);
  }

  if (req.method === 'GET' && path === '/api/v1/pay/status') {
    const orderId = Number(url.searchParams.get('orderId'));
    const order = db.orders.find(o => o.id === orderId && o.userId === userId);
    if (!order) return send(res, 2002, null, 404);
    return send(res, 0, { orderId: order.id, payStatus: order.payStatus, status: order.status });
  }

  return send(res, 404, null, 404);
});

server.listen(PORT, () => console.log(`API running at http://localhost:${PORT}`));
