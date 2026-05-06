const { request } = require('../../utils/api');

Page({
  data: {
    tabs: [
      { label: '全部', value: '' },
      { label: '待支付', value: '0' },
      { label: '已支付', value: '1' },
      { label: '已完成', value: '2' },
      { label: '已取消', value: '3' }
    ],
    activeStatus: '',
    list: []
  },
  onShow() { this.loadOrders(); },
  async loadOrders() {
    const { activeStatus } = this.data;
    const query = activeStatus === '' ? '' : `?status=${activeStatus}`;
    const data = await request(`/orders${query}`, 'GET', {}, true);
    this.setData({ list: data.list || [] });
  },
  switchTab(e) {
    this.setData({ activeStatus: e.currentTarget.dataset.value }, () => this.loadOrders());
  },
  openDetail(e) {
    wx.navigateTo({ url: `/pages/order-detail/index?id=${e.currentTarget.dataset.id}` });
  },
  async cancelOrder(e) {
    const id = e.currentTarget.dataset.id;
    await request(`/orders/${id}/cancel`, 'POST', {}, true);
    wx.showToast({ title: '已取消', icon: 'success' });
    this.loadOrders();
  }
});
