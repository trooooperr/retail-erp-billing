# GST Billing, Stock Management & Print Invoice App (MERN)

A production-grade MERN stack application for generating and printing A4 GST Invoices, managing dealers and products (Box & Piece pricing), tracking daily stock reductions, and sending low-stock email alerts.

## Features
- **Dynamic Business Settings**: Edit Business Name, Address, Phone, FSSAI No, Email, GSTIN, Invoice Prefix, Next Invoice Number, and Terms & Conditions from **Settings**.
- **Dealers (Parties)**: Add/edit/search dealers and auto-fill their details into new invoices.
- **Items & Dual-Unit Pricing (Box / Piece)**:
  - Store MRP, HSN, Box Rate (inclusive of GST), Pieces per Box, and GST %.
  - Selling in **Box (`B`)** uses `Box Rate`.
  - Selling in **Piece (`P`)** automatically calculates `Box Rate ÷ Pieces per Box`.
  - Quantity prints strictly as `<qty> B` or `<qty> P`.
- **GST-Inclusive Invoice Math**:
  - Back-calculates `Sub Total` (without GST), `SGST Payable`, and `CGST Payable` from GST-inclusive line amounts, plus `Grand Total` in numbers and Indian Rupees in words.
- **Stock & Daily Reduction Logs**:
  - Automatically deducts sold + free units on invoice creation and logs daily reductions.
  - Restores stock if an invoice is deleted.
- **Low-Stock Email Alerts**:
  - Sends automatic email alerts to the configured Settings email via Nodemailer when stock drops below threshold.

## Local Development
1. Copy `.env.example` to `.env` and set your `MONGODB_URI` (MongoDB Atlas free tier) and SMTP credentials.
2. Install dependencies:
   ```bash
   npm run install:all
   ```
3. Run backend & frontend in two terminals:
   ```bash
   npm run dev:server
   npm run dev:client
   ```

## Deploy on Render (Single Web Service)
1. Push this repository to GitHub.
2. On [Render](https://render.com), create a **New Web Service** (or use `render.yaml` Blueprint).
3. Configure:
   - **Build Command**: `npm run build`
   - **Start Command**: `npm start`
4. Add Environment Variables on Render:
   - `NODE_ENV=production`
   - `MONGODB_URI=<your-mongodb-atlas-connection-string>`
   - `SMTP_HOST=smtp.gmail.com`
   - `SMTP_PORT=587`
   - `SMTP_USER=<your-email@gmail.com>`
   - `SMTP_PASS=<your-gmail-app-password>`
   - `SMTP_FROM="Billing Alerts <your-email@gmail.com>"`
