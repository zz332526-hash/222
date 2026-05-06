const BASE_URL = 'http://127.0.0.1:3000/api/v1';

function request(url, method = 'GET', data = {}, auth = false) {
  const app = getApp();
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${BASE_URL}${url}`,
      method,
      data,
      header: auth ? { Authorization: `Bearer ${app.globalData.token}` } : {},
      success: (res) => {
        if (res.data.code === 0) resolve(res.data.data);
        else reject(res.data);
      },
      fail: reject
    });
  });
}

module.exports = { request };
