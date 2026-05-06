const db = {
  users: [],
  categories: [
    { id: 1, name: '招牌推荐', sort: 1, status: 1 },
    { id: 2, name: '饮品', sort: 2, status: 1 }
  ],
  products: [
    { id: 101, categoryId: 1, name: '红烧牛肉饭', price: 28, image: '', description: '热销', status: 1 },
    { id: 102, categoryId: 1, name: '香菇鸡肉饭', price: 24, image: '', description: '经典', status: 1 },
    { id: 201, categoryId: 2, name: '柠檬茶', price: 8, image: '', description: '解腻', status: 1 }
  ],
  orders: [],
  orderItems: [],
  makeOrderNo() {
    return `${Date.now()}${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;
  },
  newId(list) {
    return list.length ? Math.max(...list.map(i => i.id)) + 1 : 1;
  },
  newOpenId() {
    return `mock_openid_${Math.random().toString(36).slice(2, 10)}`;
  }
};

module.exports = db;
