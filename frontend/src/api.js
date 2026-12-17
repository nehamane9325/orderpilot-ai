const API_BASE = import.meta.env.VITE_API_URL || "https://orderpilot-backend-a7s9.onrender.com";

const getHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export const api = {
  async register(name, email, password) {
    const res = await fetch(`${BASE_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Registration failed");
    return data;
  },

  async login(email, password) {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Invalid email or password");
    return data;
  },

  async getOrders() {
    const res = await fetch(`${BASE_URL}/orders`, { headers: getHeaders() });
    if (!res.ok) throw new Error("Failed to load orders");
    return res.json();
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
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Failed to create order");
    return data;
  },

  async cancelOrder(id) {
    const res = await fetch(`${BASE_URL}/orders/${id}/cancel`, {
      method: "PUT",
      headers: getHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Failed to cancel order");
    return data;
  },

  async sendChat(message) {
    const res = await fetch(`${BASE_URL}/chat`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ message }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "AI service error");
    return data;
  },
};