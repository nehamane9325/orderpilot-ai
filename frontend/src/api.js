const RAW_URL = (
  import.meta.env.VITE_API_URL || "https://orderpilot-backend-a7s9.onrender.com"
).replace(/\/+$/, "");

const BASE_URL = RAW_URL.endsWith("/api") ? RAW_URL : `${RAW_URL}/api`;

const getHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const parseResponse = async (res, fallbackMessage) => {
  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }
  if (!res.ok) {
    throw new Error(data?.message || `${fallbackMessage} (HTTP ${res.status})`);
  }
  return data;
};

export const api = {
  async register(name, email, password) {
    const res = await fetch(`${BASE_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });
    return parseResponse(res, "Registration failed");
  },

  async login(email, password) {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    return parseResponse(res, "Invalid email or password");
  },

  async getOrders() {
    const res = await fetch(`${BASE_URL}/orders`, { headers: getHeaders() });
    return parseResponse(res, "Failed to load orders");
  },

  async createOrder(productName, quantity, totalAmount) {
    const res = await fetch(`${BASE_URL}/orders`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({
        productName,
        quantity: Number(quantity),
        totalAmount: Number(totalAmount),
      }),
    });
    return parseResponse(res, "Failed to create order");
  },

  async cancelOrder(id) {
    const res = await fetch(`${BASE_URL}/orders/${id}/cancel`, {
      method: "PUT",
      headers: getHeaders(),
    });
    return parseResponse(res, "Failed to cancel order");
  },

  async sendChat(message) {
    const res = await fetch(`${BASE_URL}/chat`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ message }),
    });
    return parseResponse(res, "AI service error");
  },
};