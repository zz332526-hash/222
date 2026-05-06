const { request } = require('../../utils/api');

Page({
  data: { orderId: '', paid: false },
  async onLoad(options) {
    const orderId = options.orderId;
    const status = await request(`/pay/status?orderId=${orderId}`, 'GET', {}, true);
    this.setData({ orderId, paid: status.payStatus === 1 });
  },
  goOrders() { wx.switchTab ? wx.switchTab({ url: '/pages/orders/index' }) : wx.navigateTo({ url: '/pages/orders/index' }); }
});
