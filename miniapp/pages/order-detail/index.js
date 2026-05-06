const { request } = require('../../utils/api');

const STATUS_MAP = { 0: '待支付', 1: '已支付', 2: '已完成', 3: '已取消' };

Page({
  data: { order: null, statusText: '' },
  async onLoad(options) {
    const data = await request(`/orders/${options.id}`, 'GET', {}, true);
    this.setData({ order: data, statusText: STATUS_MAP[data.status] || '未知' });
  }
});
