# VyaparFlow AI – Local Business Automation Agent

VyaparFlow AI is a practical, full-stack, and high-aesthetic business dashboard tailored for small Indian shop owners (Kirana stores) and staff. It automates and manages day-to-day operations including inventory, customers, tax invoices, credit payments, WhatsApp message drafts, dispatches, expenses, P&L analytics, and AI business suggestions.

---

## Tech Stack
* **Frontend**: React.js (Vite, Tailwind CSS, Recharts, Lucide Icons)
* **Backend**: Flask (Python)
* **Database**: SQLite (SQLAlchemy)
* **PDFs**: ReportLab
* **AI Engine**: Google Gemini API for business advice (with a rule-based advisor fallback if no API key is set or the call fails)
* **Auth**: JWT-based stateless authentication, PBKDF2-SHA256 password hashing, role-based access (shop owner / staff), per-shop data isolation

---

## Features
1. **Premium Dashboard**: Financial summaries (sales, costs, expenses, profits), weekly trends chart, low-stock notifications, recent invoices, and AI tip of the day.
2. **Kirana Inventory**: Low stock checks, category categorization, cost vs selling values, near expiry warning flags, and complete audit history logs.
3. **Billing Generator**: Real-time invoice creation, walk-in or credit customer logs, discount and GST calculation, stock auto-deduction, and delivery order flags.
4. **WhatsApp Draft Assistant**: Hindustani/Hinglish copyable template alerts for unpaid credits, delivery dispatches, supplier orders, festival sales, and customer reactivation.
5. **Credit & Payments Manager**: Pending credits tracker, invoices ledger, receipts log, and partial clearances support.
6. **Expense Logger**: Operational expense categorizations and categories percentage charts.
7. **Reports & Exports**: Date filters (today, week, month, custom range) for profit/loss summaries, instant PDF business report, and CSV stock valuation downloads.
8. **Alerts center**: Unread notification triggers on negative profits, expirations, or low stocks.

---

## Quick Start Guide

### 1. Backend Setup
1. Open terminal and navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Create a virtual environment and activate it:
   ```bash
   python -m venv venv
   # On Windows:
   venv\Scripts\activate
   # On macOS/Linux:
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Create your environment file and set a long random `JWT_SECRET_KEY`:
   ```bash
   cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
   ```
   `GEMINI_API_KEY` is optional. Leave it empty to use the built-in rule-based advisor. `GEMINI_MODEL` can override the default model name.
5. Seed the database with sample Kirana store transactions:
   ```bash
   python seed.py
   ```
6. Run the Flask application:
   ```bash
   python app.py
   ```
   *The backend will boot on port `5000` (http://localhost:5000).*

### 2. Frontend Setup
1. In a new terminal window, navigate to the frontend folder:
   ```bash
   cd frontend
   ```
2. Install npm packages:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
   *The frontend will run on port `5173` (http://localhost:5173).*

---

## Seed Demo Logins
> These accounts are for local demos only. Do not deploy with them.

The database seeder prepares a default shop called **"Bharat Grocery Store"** in Navi Mumbai with active invoices, deliveries, expenses, low stock flags, and alerts. You can sign in immediately:

* **Admin/Owner Account**:
  * Username: `admin`
  * Password: `admin123`
* **Staff/Helper Account**:
  * Username: `staff`
  * Password: `staff123`

---

## Security Notes
- JWT authentication with owner and staff roles; public registration only creates shop-owner accounts.
- Every record is scoped to the user's shop, and ownership is checked on product, customer, invoice, expense, delivery, alert and report routes.
- Invoice PDF and report export endpoints require authentication.
- CORS is limited to the origins in `CORS_ORIGINS`; Flask debug mode is off unless `FLASK_DEBUG=1`.
- Secrets come from environment variables. The server refuses to start in production without `JWT_SECRET_KEY`. `.env` files and local databases are git-ignored.

## Troubleshooting Notes

* **Port 5000 is occupied**: If port 5000 is occupied by another local service, change the port in `backend/app.py` (`app.run(port=5000)`) and update the `API_URL` variable in `frontend/src/context/AuthContext.jsx`.
* **RequestsDependencyWarning**: If you see a python dependency warning regarding `urllib3` or `chardet`, it is a minor warning and does not impact backend operations.
* **Password hashing**: PBKDF2-SHA256 from Python's standard `hashlib` is used, so no C compiler is needed on Windows.
