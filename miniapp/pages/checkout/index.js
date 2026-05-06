const { request } = require('../../utils/api');
Page({
  data: { cart: [], tableNo: 'A01', total: 0 },
  onShow() {
    const cart = getApp().globalData.cart || [];
    const total = cart.reduce((s, i) => s + i.price * i.quantity, 0);
    this.setData({ cart, total });
  },
  onTableNoInput(e) { this.setData({ tableNo: e.detail.value }); },
  async submitOrder() {
    const { cart, tableNo } = this.data;
    const items = cart.map(i => ({ productId: i.productId, quantity: i.quantity }));
    const order = await request('/orders', 'POST', { tableNo, items }, true);
    const payParams = await request('/pay/wx', 'POST', { orderId: order.orderId }, true);
    console.log('mock pay params', payParams);
    await request('/pay/mock-success', 'POST', { orderId: order.orderId }, true);
    getApp().globalData.cart = [];
    wx.redirectTo({ url: `/pages/pay-result/index?orderId=${order.orderId}` });
  }
});
