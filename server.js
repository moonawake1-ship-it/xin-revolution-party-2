// server.js — JSON 檔儲存版本（免 better-sqlite3）+ 付款即時通知
const express = require("express");
const cors = require("cors");
const path = require("path");
const http = require("http");
const { Server } = require("socket.io");
const dotenv = require("dotenv");
const Stripe = require("stripe");
const fs = require("fs");

dotenv.config();
const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "");

// ---------- 簡易 JSON Database ----------
const DATA_FILE = path.join(__dirname, "data.json");
function loadDB() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify({ contacts: [], orders: [] }, null, 2));
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf-8"));
}
function saveDB(db) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2));
}

// ---------- Stripe Webhook（放在 json 解析前） ----------
app.post("/webhook", express.raw({ type: "application/json" }), (req, res) => {
  try {
    const sig = req.headers["stripe-signature"];
    const event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET || ""
    );

    if (event.type === "payment_intent.succeeded" || event.type === "payment_intent.payment_failed") {
      const pi = event.data.object; // PaymentIntent
      const db = loadDB();
      const idx = db.orders.findIndex(o => o.payment_intent === pi.id);
      if (idx >= 0) {
        db.orders[idx].status = (event.type === "payment_intent.succeeded") ? "succeeded" : "failed";
        saveDB(db);

        // ✅ 即時通知（推給所有連線中的前端，例如 admin.html）
        io.emit("payment-update", {
          payment_intent: db.orders[idx].payment_intent,
          product: db.orders[idx].product,
          amount: db.orders[idx].amount,
          currency: db.orders[idx].currency,
          status: db.orders[idx].status,
          time: new Date().toISOString()
        });
      }
    }
    res.json({ received: true });
  } catch (err) {
    console.error("Webhook verify failed:", err.message);
    res.sendStatus(400);
  }
});

// ---------- Middlewares ----------
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/", express.static(path.join(__dirname, "public")));

// ---------- API: 建立付款 Intent ----------
app.post("/api/create-payment-intent", async (req, res) => {
  try {
    const { product = "Donation", amount = 50000, currency = "twd" } = req.body; // amount 以「分」
    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency,
      automatic_payment_methods: { enabled: true },
      description: `Xin Revolution Party - ${product}`,
      metadata: { product }
    });

    const db = loadDB();
    const order = {
      id: db.orders.length + 1,
      product,
      amount,
      currency,
      status: "created",
      payment_intent: paymentIntent.id,
      created_at: new Date().toISOString()
    };
    db.orders.push(order);
    saveDB(db);

    // ✅ 即時通知：剛建立一筆付款
    io.emit("payment-created", {
      payment_intent: order.payment_intent,
      product: order.product,
      amount: order.amount,
      currency: order.currency,
      status: order.status,
      time: order.created_at
    });

    res.json({ clientSecret: paymentIntent.client_secret });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create payment intent" });
  }
});

// ---------- API: 聯絡表單 ----------
app.post("/api/contact", (req, res) => {
  const { name = "", email = "", message = "" } = req.body;
  const db = loadDB();
  const row = {
    id: db.contacts.length + 1,
    name, email, message,
    created_at: new Date().toISOString()
  };
  db.contacts.push(row);
  saveDB(db);

  // （可選）表單新留言也推播
  io.emit("contact-created", row);

  res.json({ ok: true });
});

// ---------- 後台（簡易登入 + 查詢） ----------
app.get("/admin", (req, res) => res.sendFile(path.join(__dirname, "public", "admin.html")));

app.post("/api/admin/login", (req, res) => {
  const { password } = req.body;
  if (password === (process.env.ADMIN_PASSWORD || "")) return res.json({ ok: true });
  return res.status(401).json({ ok: false });
});

app.get("/api/admin/contacts", (req, res) => {
  const db = loadDB();
  res.json(db.contacts.sort((a, b) => (a.created_at < b.created_at ? 1 : -1)));
});

app.get("/api/admin/orders", (req, res) => {
  const db = loadDB();
  res.json(db.orders.sort((a, b) => (a.created_at < b.created_at ? 1 : -1)));
});

// ---------- 即時聊天室 ----------
io.on("connection", (socket) => {
  socket.on("join", (room) => socket.join(room || "public"));
  socket.on("message", ({ room, name, text }) => {
    io.to(room || "public").emit("message", {
      name: name || "訪客",
      text,
      at: new Date().toISOString(),
    });
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
