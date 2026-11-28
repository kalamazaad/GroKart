/**
 * FreshCart Logistics — Centralized API Client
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
      // Clear token if it was an authenticated endpoint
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
    // Check if network error (Backend unreachable)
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

  // PUT /inventory/:productId -> Inventory (ADMIN only)
  update(productId, inventory) {
    return request(`/inventory/${productId}`, {
      method: 'PUT',
      body: JSON.stringify(inventory),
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
};

/* ==================== HEALTH / GATEWAY CHECK ==================== */
export async function checkGatewayHealth() {
  try {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: '__ping__', password: '' }),
    });
    // Even if it returns 200 with { status: "error", message: "Invalid credentials" }, it means Gateway is responding!
    return res.status === 200 || res.status === 400 || res.status === 401;
  } catch {
    return false;
  }
}
