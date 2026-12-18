import { useState, useEffect, useRef } from "react";
import { api } from "./api";
import "./App.css";

const INITIAL_MESSAGES = [
  {
    sender: "bot",
    text: "Hi! I am OrderPilot AI. Ask me about your orders, return policy, or tell me to cancel an order!",
  },
];

const QUICK_PROMPTS = [
  "Show my orders",
  "Pending orders total?",
  "What is your return policy?",
];

const formatINR = (value) =>
  new Intl.NumberFormat("en-IN").format(Number(value) || 0);

const getInitial = (name) => (name?.trim()?.[0] || "U").toUpperCase();

function BrandLogo({ size = "sm" }) {
  return (
    <span
      className={`brand-mark ${size === "lg" ? "brand-mark-lg" : ""}`}
      aria-hidden="true"
    >
      <svg
        width={size === "lg" ? "24" : "19"}
        height={size === "lg" ? "24" : "19"}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
        <path d="m3.3 7 8.7 5 8.7-5" />
        <path d="M12 22V12" />
      </svg>
    </span>
  );
}

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Auth states
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Orders states
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [productName, setProductName] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [totalAmount, setTotalAmount] = useState("");
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  // AI Chat states
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const chatBoxRef = useRef(null);

  const showToast = (type, text) => {
    setToast({ type, text });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const fetchOrders = async (showSpinner = false) => {
    if (showSpinner) setOrdersLoading(true);
    try {
      const data = await api.getOrders();
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      showToast("error", err.message || "Could not load orders.");
    } finally {
      if (showSpinner) setOrdersLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchOrders(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    if ((messages.length > 1 || chatLoading) && chatBoxRef.current) {
      chatBoxRef.current.scrollTo({
        top: chatBoxRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages, chatLoading]);

  const switchAuthMode = (registerMode) => {
    setIsRegister(registerMode);
    setAuthError("");
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    if (authLoading) return;
    setAuthError("");
    setAuthLoading(true);
    try {
      const trimmedEmail = email.trim();
      const data = isRegister
        ? await api.register(name.trim(), trimmedEmail, password)
        : await api.login(trimmedEmail, password);
      localStorage.setItem("token", data.token);
      const userInfo = { name: data.name, email: data.email };
      localStorage.setItem("user", JSON.stringify(userInfo));
      setUser(userInfo);
      setPassword("");
    } catch (err) {
      setAuthError(err.message || "Authentication failed. Please try again.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setOrders([]);
    setMessages(INITIAL_MESSAGES);
    setToast(null);
    setAuthError("");
  };

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    if (!productName.trim() || !totalAmount || orderSubmitting) return;
    setOrderSubmitting(true);
    try {
      await api.createOrder(productName.trim(), quantity, totalAmount);
      setProductName("");
      setQuantity(1);
      setTotalAmount("");
      await fetchOrders(false);
      showToast("success", "Order placed successfully!");
    } catch (err) {
      showToast("error", err.message || "Failed to create order.");
    } finally {
      setOrderSubmitting(false);
    }
  };

  const handleCancelOrder = async (id) => {
    if (cancellingId !== null) return;
    setCancellingId(id);
    try {
      await api.cancelOrder(id);
      await fetchOrders(false);
      showToast("success", `Order #${id} cancelled.`);
    } catch (err) {
      showToast("error", err.message || "Failed to cancel order.");
    } finally {
      setCancellingId(null);
    }
  };

  const sendChatMessage = async (text) => {
    const userMsg = text.trim();
    if (!userMsg || chatLoading) return;

    setMessages((prev) => [...prev, { sender: "user", text: userMsg }]);
    setChatInput("");
    setChatLoading(true);

    try {
      const data = await api.sendChat(userMsg);
      setMessages((prev) => [...prev, { sender: "bot", text: data.reply }]);
      fetchOrders(false);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { sender: "bot", text: "Sorry, something went wrong: " + err.message },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleSendChat = (e) => {
    e.preventDefault();
    sendChatMessage(chatInput);
  };

  const pendingCount = orders.filter((o) => o.status === "PENDING").length;
  const activeValue = orders
    .filter((o) => o.status !== "CANCELLED")
    .reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);

  if (!user) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <div className="auth-brand">
            <BrandLogo size="lg" />
            <h1>OrderPilot AI</h1>
            <p className="subtitle">
              {isRegister
                ? "Create your account to manage orders"
                : "Sign in to your order dashboard"}
            </p>
          </div>

          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={!isRegister}
              className={`auth-tab ${!isRegister ? "active" : ""}`}
              onClick={() => switchAuthMode(false)}
              disabled={authLoading}
            >
              Login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isRegister}
              className={`auth-tab ${isRegister ? "active" : ""}`}
              onClick={() => switchAuthMode(true)}
              disabled={authLoading}
            >
              Register
            </button>
          </div>

          {authError && (
            <div className="error-box" role="alert">
              {authError}
            </div>
          )}

          <form onSubmit={handleAuth} className="auth-form">
            {isRegister && (
              <div className="field">
                <label htmlFor="auth-name">Full Name</label>
                <input
                  id="auth-name"
                  type="text"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  required
                />
              </div>
            )}

            <div className="field">
              <label htmlFor="auth-email">Email Address</label>
              <input
                id="auth-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                type="password"
                placeholder="Minimum 6 characters"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={isRegister ? "new-password" : "current-password"}
                required
              />
            </div>

            <button
              type="submit"
              className="btn-primary btn-full"
              disabled={authLoading}
            >
              {authLoading && <span className="spinner" />}
              {authLoading
                ? isRegister
                  ? "Creating account..."
                  : "Signing in..."
                : isRegister
                  ? "Sign Up"
                  : "Login"}
            </button>
          </form>

          {authLoading && (
            <p className="auth-hint">
              Connecting to server… free hosting cold start may take ~50s on the
              first request.
            </p>
          )}

          <p className="auth-footer-note">
            {isRegister ? "Already have an account?" : "New to OrderPilot?"}{" "}
            <button
              type="button"
              className="link-btn"
              onClick={() => switchAuthMode(!isRegister)}
              disabled={authLoading}
            >
              {isRegister ? "Login" : "Create account"}
            </button>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-layout">
      <header className="navbar">
        <div className="navbar-inner">
          <div className="navbar-brand">
            <BrandLogo size="sm" />
            <h2>OrderPilot AI</h2>
          </div>

          <div className="nav-right">
            <div className="user-pill" title={user.email || user.name}>
              <span className="user-avatar">{getInitial(user.name)}</span>
              <span className="user-name">{user.name}</span>
            </div>
            <button onClick={handleLogout} className="btn-logout">
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        {toast && (
          <div className={`toast ${toast.type}`} role="status">
            <span>{toast.text}</span>
            <button
              type="button"
              className="toast-close"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
            >
              ×
            </button>
          </div>
        )}

        {/* KPI Summary Strip */}
        <section className="stats-grid" aria-label="Order summary">
          <div className="stat-card">
            <span className="stat-label">Total Orders</span>
            <span className="stat-value">{orders.length}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Pending</span>
            <span className="stat-value">{pendingCount}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Active Value</span>
            <span className="stat-value accent">₹{formatINR(activeValue)}</span>
          </div>
        </section>

        <div className="main-grid">
          {/* Left: Orders Dashboard */}
          <section className="orders-section">
            <div className="card">
              <div className="card-header">
                <h3>Place New Order</h3>
              </div>
              <form onSubmit={handleCreateOrder} className="order-form">
                <div className="field order-form-product">
                  <label htmlFor="order-product">Product Name</label>
                  <input
                    id="order-product"
                    type="text"
                    placeholder="e.g. Gaming Mouse"
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="order-qty">Qty</label>
                  <input
                    id="order-qty"
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="order-amount">Total (₹)</label>
                  <input
                    id="order-amount"
                    type="number"
                    min="1"
                    placeholder="Amount"
                    value={totalAmount}
                    onChange={(e) => setTotalAmount(e.target.value)}
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="btn-primary order-form-submit"
                  disabled={orderSubmitting}
                >
                  {orderSubmitting && <span className="spinner" />}
                  {orderSubmitting ? "Adding..." : "Add Order"}
                </button>
              </form>
            </div>

            <div className="card">
              <div className="card-header">
                <h3>My Orders</h3>
                <span className="count-pill">{orders.length}</span>
              </div>

              {ordersLoading ? (
                <div className="empty-state">
                  <span className="spinner spinner-dark" />
                  <p>Loading your orders...</p>
                </div>
              ) : orders.length === 0 ? (
                <div className="empty-state">
                  <p>No orders yet. Place your first order above!</p>
                </div>
              ) : (
                <>
                  {/* Desktop Table */}
                  <div className="orders-table-wrap">
                    <table className="orders-table">
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Product</th>
                          <th>Qty</th>
                          <th>Amount</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.map((o) => {
                          const status = o.status || "PENDING";
                          const canCancel =
                            status !== "CANCELLED" && status !== "DELIVERED";
                          return (
                            <tr key={o.id}>
                              <td className="id-cell">#{o.id}</td>
                              <td className="product-cell">{o.productName}</td>
                              <td>{o.quantity}</td>
                              <td className="amount-cell">
                                ₹{formatINR(o.totalAmount)}
                              </td>
                              <td>
                                <span
                                  className={`badge ${status.toLowerCase()}`}
                                >
                                  {status}
                                </span>
                              </td>
                              <td className="action-cell">
                                {canCancel && (
                                  <button
                                    type="button"
                                    onClick={() => handleCancelOrder(o.id)}
                                    className="btn-cancel"
                                    disabled={cancellingId === o.id}
                                  >
                                    {cancellingId === o.id
                                      ? "Cancelling..."
                                      : "Cancel"}
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Card List */}
                  <div className="orders-mobile-list">
                    {orders.map((o) => {
                      const status = o.status || "PENDING";
                      const canCancel =
                        status !== "CANCELLED" && status !== "DELIVERED";
                      return (
                        <article key={o.id} className="order-mobile-card">
                          <div className="order-mobile-top">
                            <div className="order-mobile-title">
                              <span className="order-mobile-id">#{o.id}</span>
                              <span className="order-mobile-name">
                                {o.productName}
                              </span>
                            </div>
                            <span className={`badge ${status.toLowerCase()}`}>
                              {status}
                            </span>
                          </div>

                          <div className="order-mobile-meta">
                            <span>Qty: {o.quantity}</span>
                            <span className="order-mobile-amount">
                              ₹{formatINR(o.totalAmount)}
                            </span>
                          </div>

                          {canCancel && (
                            <button
                              type="button"
                              onClick={() => handleCancelOrder(o.id)}
                              className="btn-cancel btn-cancel-mobile"
                              disabled={cancellingId === o.id}
                            >
                              {cancellingId === o.id
                                ? "Cancelling..."
                                : "Cancel Order"}
                            </button>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </section>

          {/* Right: AI Chat Widget */}
          <section className="chat-section card">
            <div className="chat-header">
              <div className="chat-header-info">
                <span className="ai-badge-icon" aria-hidden="true">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 8V4H8" />
                    <rect width="16" height="12" x="4" y="8" rx="2" />
                    <path d="M2 14h2" />
                    <path d="M20 14h2" />
                    <path d="M15 13v2" />
                    <path d="M9 13v2" />
                  </svg>
                </span>
                <div>
                  <h3>AI Support Agent</h3>
                  <span className="online-status">
                    <span className="online-dot" />
                    Online
                  </span>
                </div>
              </div>
            </div>

            <div className="chat-box" ref={chatBoxRef}>
              {messages.map((m, i) => (
                <div key={i} className={`msg ${m.sender}`}>
                  {m.text}
                </div>
              ))}
              {chatLoading && (
                <div className="msg bot typing">
                  <span>Thinking</span>
                  <span className="typing-dots" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </span>
                </div>
              )}
            </div>

            <div className="quick-prompts">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="chip-btn"
                  disabled={chatLoading}
                  onClick={() => sendChatMessage(prompt)}
                >
                  {prompt}
                </button>
              ))}
            </div>

            <form onSubmit={handleSendChat} className="chat-form">
              <input
                type="text"
                placeholder="Ask about orders or cancel #1..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                disabled={chatLoading}
              />
              <button
                type="submit"
                className="btn-primary chat-send-btn"
                disabled={chatLoading || !chatInput.trim()}
              >
                Send
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}