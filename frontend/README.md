# OrderPilot AI — Full-Stack AI Order Management & Support Agent

OrderPilot AI is a full-stack e-commerce order management platform featuring an embedded **Google Gemini AI Support Agent** capable of real-time **function calling (tool execution)** directly against a live MySQL database.

---

## Key Features

- **JWT Authentication & Security:** Secure user registration and login using Spring Security, BCrypt password hashing, and stateless JWT tokens.
- **Order Management Dashboard:** Create, view, and cancel orders in real time with live status tracking (`PENDING`, `SHIPPED`, `DELIVERED`, `CANCELLED`).
- **AI Support Agent (Tool Calling):** Powered by **Spring AI + Google Gemini (`gemini-3.5-flash-lite`)**, the assistant can:
  - Fetch live user orders directly from MySQL (`"Show my orders"`).
  - Cancel active orders on behalf of the user (`"Cancel my order #1"`).
  - Maintain conversation context across turns and answer store return/refund policy questions.
- **Global Exception Handling:** Clean, structured JSON error responses surfaced directly to the frontend UI.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Backend** | Java 17+, Spring Boot, Spring Security (JWT), Spring Data JPA, Spring AI |
| **AI Model** | Google Gemini (`gemini-3.5-flash-lite`) |
| **Database** | MySQL 8 |
| **Frontend** | React, Vite, CSS3 |

---

## Project Structure

```text
orderpilot-ai/
├── backend/          # Spring Boot REST API + Spring AI Agent
│   ├── src/main/java/com/orderpilot/backend/
│   │   ├── ai/
│   │   ├── controller/
│   │   ├── dto/
│   │   ├── entity/
│   │   ├── exception/
│   │   ├── repository/
│   │   ├── security/
│   │   └── service/
│   └── pom.xml
└── frontend/         # React + Vite Dashboard & AI Chat UI
    ├── src/
    │   ├── api.js
    │   ├── App.jsx
    │   └── App.css
    └── package.json