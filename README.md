# Xin Revolution Party — MVP

深色美學、置中排版、Stripe 刷卡（Visa/MasterCard）、Socket.IO 即時對話、SQLite 表單/訂單後台。

## 🚀 快速開始
1. 安裝 Node.js 18+
2. 進入資料夾並安裝套件：
   ```bash
   npm install
   ```
3. 建立 `.env`：
   ```env
   STRIPE_SECRET_KEY=sk_test_xxx
   STRIPE_WEBHOOK_SECRET=whsec_xxx
   ADMIN_PASSWORD=123456
   PORT=3000
   ```
4. 置換前端 `public/main.js` 與 `public/shop.js` 的 `pk_test_replace_with_your_publishable_key`
5. 啟動：
   ```bash
   npm run dev
   ```
6. 開啟 `http://localhost:3000`

## 🔒 Webhook（可選）
部署後在 Stripe 後台設定 Webhook 指向：
`POST https://你的網域/webhook` ，事件：`payment_intent.succeeded`, `payment_intent.payment_failed`。

---

- 前端：全部置中、70–80% 主容器、圖片 60% 寬、自適應、所有按鈕/卡片/表單皆有陰影與 hover 動畫。
- 後端：Express + Stripe + SQLite（better-sqlite3），即時對話使用 Socket.IO。
