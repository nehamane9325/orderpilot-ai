import { useState, useEffect, useRef } from "react";
import { api } from "./api";
import "./App.css";

export default function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("user");
    return saved ? JSON.parse(saved) : null;
  });

  // Auth states
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");

  // Orders states
  const [orders, setOrders] = useState([]);
  const [productName, setProductName] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [totalAmount, setTotalAmount] = useState("");

  // AI Chat states
  const [messages, setMessages] = useState([
    {
      sender: "bot",
      text: "Hi! I am OrderPilot AI. Ask me about your orders, return policy, or tell me to cancel an order!",
    },
  ]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    if (user) fetchOrders();
  }, [user]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, chatLoading]);

  const fetchOrders = async () => {
    try {
      const data = await api.getOrders();
      setOrders(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthError("");
    try {
      const data = isRegister
        ? await api.register(name, email, password)
        : await api.login(email, password);
      localStorage.setItem("token", data.token);
      const userInfo = { name: data.name, email: data.email };
      localStorage.setItem("user", JSON.stringify(userInfo));
      setUser(userInfo);
    } catch (err) {
      setAuthError(err.message);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    setUser(null);
    setOrders([]);
  };

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    if (!productName || !totalAmount) return;
    try {
      await api.createOrder(productName, quantity, totalAmount);
      setProductName("");
      setQuantity(1);
      setTotalAmount("");
      fetchOrders();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleCancelOrder = async (id) => {
    try {
      await api.cancelOrder(id);
      fetchOrders();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleSendChat = async (e) => {
    e.preventDefault();
    if (!chatInput.trim() || chatLoading) return;

    const userMsg = chatInput.trim();
    setMessages((prev) => [...prev, { sender: "user", text: userMsg }]);
    setChatInput("");
    setChatLoading(true);

    try {
      const data = await api.sendChat(userMsg);
      setMessages((prev) => [...prev, { sender: "bot", text: data.reply }]);
      fetchOrders();
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { sender: "bot", text: "Sorry, something went wrong: " + err.message },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <h1>OrderPilot AI</h1>
          <p className="subtitle">
            {isRegister ? "Create your account" : "Sign in to your dashboard"}
          </p>
          {authError && <div className="error-box">{authError}</div>}
          <form onSubmit={handleAuth}>
            {isRegister && (
              <input
                type="text"
                placeholder="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            )}
            <input
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              type="password"
              placeholder="Password (min 6 chars)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button type="submit" className="btn-primary">
              {isRegister ? "Sign Up" : "Login"}
            </button>
          </form>
          <p className="toggle-text">
            {isRegister ? "Already have an account?" : "New to OrderPilot?"}{" "}
            <span onClick={() => setIsRegister(!isRegister)}>
              {isRegister ? "Login" : "Register"}
            </span>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-layout">
      <header className="navbar">
        <h2>OrderPilot AI</h2>
        <div className="nav-right">
          <span>Welcome, {user.name}</span>
          <button onClick={handleLogout} className="btn-logout">
            Logout
          </button>
        </div>
      </header>

      <main className="main-grid">
        {/* Left: Orders Dashboard */}
        <section className="orders-section">
          <div className="card">
            <h3>Place New Order</h3>
            <form onSubmit={handleCreateOrder} className="order-form">
              <input
                type="text"
                placeholder="Product Name (e.g. Gaming Mouse)"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                required
              />
              <input
                type="number"
                min="1"
                placeholder="Qty"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                required
              />
              <input
                type="number"
                min="1"
                placeholder="Total ₹"
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value)}
                required
              />
              <button type="submit" className="btn-primary">
                Add Order
              </button>
            </form>
          </div>

          <div className="card">
            <h3>My Orders ({orders.length})</h3>
            {orders.length === 0 ? (
              <p className="empty-text">No orders yet. Place your first order above!</p>
            ) : (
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
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td>#{o.id}</td>
                      <td>{o.productName}</td>
                      <td>{o.quantity}</td>
                      <td>₹{o.totalAmount}</td>
                      <td>
                        <span className={`badge ${o.status.toLowerCase()}`}>
                          {o.status}
                        </span>
                      </td>
                      <td>
                        {o.status !== "CANCELLED" && o.status !== "DELIVERED" && (
                          <button
                            onClick={() => handleCancelOrder(o.id)}
                            className="btn-cancel"
                          >
                            Cancel
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        {/* Right: AI Chat Widget */}
        <section className="chat-section card">
          <h3>AI Support Agent</h3>
          <div className="chat-box">
            {messages.map((m, i) => (
              <div key={i} className={`msg ${m.sender}`}>
                {m.text}
              </div>
            ))}
            {chatLoading && <div className="msg bot typing">OrderPilot AI is thinking...</div>}
            <div ref={chatEndRef} />
          </div>
          <form onSubmit={handleSendChat} className="chat-form">
            <input
              type="text"
              placeholder='Try: "What is my order #1 status?" or "Cancel order #1"'
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              disabled={chatLoading}
            />
            <button type="submit" className="btn-primary" disabled={chatLoading}>
              Send
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}