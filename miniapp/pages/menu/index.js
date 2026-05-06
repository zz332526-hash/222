const { request } = require('../../utils/api');

Page({
  data: { categories: [], cartCount: 0 },
  async onLoad() {
    await this.login();
    const data = await request('/menu');
    this.setData({ categories: data.categories });
  },
  async login() {
    const app = getApp();
    if (app.globalData.token) return;
    const res = await request('/auth/wx-login', 'POST', { code: 'mock', nickname: '用户' });
    app.globalData.token = res.token;
  },
  addToCart(e) {
    const product = e.currentTarget.dataset.product;
    const app = getApp();
    const cart = app.globalData.cart;
    const idx = cart.findIndex(i => i.productId === product.id);
    if (idx >= 0) cart[idx].quantity += 1;
    else cart.push({ productId: product.id, name: product.name, price: product.price, quantity: 1 });
    app.globalData.cart = cart;
    this.setData({ cartCount: cart.reduce((s, i) => s + i.quantity, 0) });
  },
  goCheckout() { wx.navigateTo({ url: '/pages/checkout/index' }); }
});
