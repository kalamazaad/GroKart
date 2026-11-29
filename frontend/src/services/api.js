/**
 * GroKart Logistics & Prime Marketplace — Centralized API Client
 * Connects directly through the API Gateway (port 8080 or Vite proxy)
 */

const rawBase = (import.meta.env.VITE_API_BASE || '').trim();
export const API_BASE = rawBase.replace(/\/+$/, '');
export const TARGET_BACKEND = API_BASE || 'http://localhost:8080';

// Token and Session helpers
export const getStoredToken = () => localStorage.getItem('freshcart_token') || '';
export const getStoredUser = () => {
  try {
    const raw = localStorage.getItem('freshcart_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const setSession = (token, user) => {
  if (token) localStorage.setItem('freshcart_token', token);
  if (user) localStorage.setItem('freshcart_user', JSON.stringify(user));
};

export const clearSession = () => {
  localStorage.removeItem('freshcart_token');
  localStorage.removeItem('freshcart_user');
};

/**
 * Common request wrapper
 */
async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const token = getStoredToken();

  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = {
    ...options,
    headers,
  };

  try {
    const res = await fetch(url, config);

    // If 401 Unauthorized, maybe token expired
    if (res.status === 401) {
      if (token && !endpoint.startsWith('/auth/')) {
        console.warn('Authentication expired or invalid');
      }
    }

    const contentType = res.headers.get('content-type') || '';
    let data = null;
    if (contentType.includes('application/json')) {
      data = await res.json();
    } else {
      const text = await res.text();
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
    }

    if (!res.ok) {
      const errorMessage =
        (data && (data.message || data.error)) ||
        `HTTP ${res.status}: ${res.statusText}`;
      const err = new Error(errorMessage);
      err.status = res.status;
      err.data = data;
      throw err;
    }

    return data;
  } catch (err) {
    if (err.name === 'TypeError' && err.message.includes('fetch')) {
      const isRender = TARGET_BACKEND.includes('onrender.com');
      const renderNote = isRender
        ? ' Note: Render free tier services spin down after inactivity and may take ~50 seconds to wake up on the first request.'
        : '';
      const networkError = new Error(`Cannot reach Backend Gateway (${TARGET_BACKEND}).${renderNote}`);
      networkError.isNetworkError = true;
      throw networkError;
    }
    throw err;
  }
}

/* ==================== AUTH API ==================== */
export const authApi = {
  // POST /auth/login -> { status: "success", token, userId, role }
  async login(email, password) {
    const res = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (res.status === 'error') {
      throw new Error(res.message || 'Login failed');
    }
    return res;
  },

  // POST /auth/register -> { status: "success", message, userId }
  async register(name, email, password, role = 'CUSTOMER') {
    const res = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, role }),
    });
    if (res.status === 'error') {
      throw new Error(res.message || 'Registration failed');
    }
    return res;
  },
};

/* ==================== PRODUCTS API ==================== */
export const productsApi = {
  // GET /products -> List<Product>
  getAll() {
    return request('/products');
  },

  // GET /products/:id -> Product
  getById(id) {
    return request(`/products/${id}`);
  },

  // POST /products -> Product (ADMIN only)
  create(product) {
    return request('/products', {
      method: 'POST',
      body: JSON.stringify(product),
    });
  },

  // PUT /products/:id -> Product (ADMIN only)
  update(id, product) {
    return request(`/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(product),
    });
  },

  // DELETE /products/:id (ADMIN only)
  delete(id) {
    return request(`/products/${id}`, {
      method: 'DELETE',
    });
  },
};

/* ==================== INVENTORY API ==================== */
export const inventoryApi = {
  // GET /inventory -> List<Inventory>
  getAll() {
    return request('/inventory');
  },

  // GET /inventory/:productId -> Inventory
  getByProductId(productId) {
    return request(`/inventory/${productId}`);
  },

  // POST /inventory -> Inventory (ADMIN only)
  create(inventory) {
    return request('/inventory', {
      method: 'POST',
      body: JSON.stringify(inventory),
    });
  },

  // PUT /inventory/:productId -> Inventory (ADMIN only - triggers refill notification if restocked)
  update(productId, inventory) {
    return request(`/inventory/${productId}`, {
      method: 'PUT',
      body: JSON.stringify(inventory),
    });
  },

  // DELETE /inventory/:productId -> void (ADMIN only)
  delete(productId) {
    return request(`/inventory/${productId}`, {
      method: 'DELETE',
    });
  },
};

/* ==================== ORDERS API ==================== */
export const ordersApi = {
  // POST /orders -> { status: "success"|"error", order, message }
  // items: [ { productId, quantity } ]
  async placeOrder(items) {
    const res = await request('/orders', {
      method: 'POST',
      body: JSON.stringify({ items }),
    });
    if (res.status === 'error') {
      throw new Error(res.message || 'Order could not be placed');
    }
    return res;
  },

  // GET /orders/my -> List<Order> (Current user history)
  getMyOrders() {
    return request('/orders/my');
  },

  // GET /orders -> List<Order> (ADMIN view of all orders)
  getAllOrders() {
    return request('/orders');
  },

  // GET /orders/:id -> Order
  getOrderById(id) {
    return request(`/orders/${id}`);
  },

  // POST /orders/:id/cancel -> { status: "success", order, message }
  async cancelOrder(id) {
    const res = await request(`/orders/${id}/cancel`, {
      method: 'POST',
    });
    if (res.status === 'error') {
      throw new Error(res.message || 'Order cancellation failed');
    }
    return res;
  },
};

/* ==================== CART API ==================== */
export const cartApi = {
  // GET /cart -> CartSummaryDto
  getCart() {
    return request('/cart');
  },

  // POST /cart/items -> CartSummaryDto
  addItem(productId, quantity = 1, productName = '', price = null, category = '') {
    return request('/cart/items', {
      method: 'POST',
      body: JSON.stringify({ productId, quantity, productName, price, category }),
    });
  },

  // PUT /cart/items/:productId -> CartSummaryDto
  updateQuantity(productId, quantity) {
    return request(`/cart/items/${productId}`, {
      method: 'PUT',
      body: JSON.stringify({ quantity }),
    });
  },

  // DELETE /cart/items/:productId -> CartSummaryDto
  removeItem(productId) {
    return request(`/cart/items/${productId}`, {
      method: 'DELETE',
    });
  },

  // DELETE /cart -> void
  clearCart() {
    return request('/cart', {
      method: 'DELETE',
    });
  },

  // POST /cart/sync -> CartSummaryDto
  syncCart(items) {
    return request('/cart/sync', {
      method: 'POST',
      body: JSON.stringify(items),
    });
  },
};

/* ==================== USERS API ==================== */
export const usersApi = {
  // GET /users -> List<User> (ADMIN only)
  getAll() {
    return request('/users');
  },

  // GET /users/:id -> User
  getById(id) {
    return request(`/users/${id}`);
  },

  // PUT /users/:id -> User (ADMIN only)
  update(id, userData) {
    return request(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(userData),
    });
  },

  // DELETE /users/:id (ADMIN only)
  delete(id) {
    return request(`/users/${id}`, {
      method: 'DELETE',
    });
  },
};

/* ==================== NOTIFICATIONS API ==================== */
export const notificationsApi = {
  // GET /notifications -> List<StockNotification> (ADMIN only)
  getAll() {
    return request('/notifications');
  },

  // GET /notifications/active -> List<StockNotification> (ADMIN only)
  getActive() {
    return request('/notifications/active');
  },

  // PUT /notifications/:id/acknowledge -> StockNotification (ADMIN only)
  acknowledge(id) {
    return request(`/notifications/${id}/acknowledge`, {
      method: 'PUT',
    });
  },

  // DELETE /notifications/:id -> void (ADMIN only)
  delete(id) {
    return request(`/notifications/${id}`, {
      method: 'DELETE',
    });
  },

  // POST /notifications/trigger-low-stock (ADMIN / Test simulation)
  triggerLowStock(productId, currentQuantity, threshold, productName) {
    return request('/notifications/trigger-low-stock', {
      method: 'POST',
      body: JSON.stringify({ productId, currentQuantity, threshold, productName }),
    });
  },

  // POST /notifications/trigger-restocked (ADMIN / Test simulation)
  triggerRestocked(productId, newQuantity) {
    return request('/notifications/trigger-restocked', {
      method: 'POST',
      body: JSON.stringify({ productId, newQuantity }),
    });
  },

  // POST /notifications/subscribe -> StockSubscription (CUSTOMER)
  subscribe(productId) {
    return request('/notifications/subscribe', {
      method: 'POST',
      body: JSON.stringify({ productId }),
    });
  },

  // GET /notifications/subscriptions/my -> List<StockSubscription> (CUSTOMER)
  getMySubscriptions() {
    return request('/notifications/subscriptions/my');
  },
};

/* ==================== HEALTH / GATEWAY CHECK ==================== */
export async function checkGatewayHealth() {
  try {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: '__ping__', password: '' }),
    });
    return res.status === 200 || res.status === 400 || res.status === 401;
  } catch {
    return false;
  }
}
