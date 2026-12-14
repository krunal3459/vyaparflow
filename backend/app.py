import os
import secrets
import jwt
from datetime import datetime, timedelta
from functools import wraps
from io import BytesIO, StringIO
import csv

from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from dotenv import load_dotenv
import requests

# ReportLab imports for PDF generation
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch

# Import db and models
from models import (
    db, User, Shop, Product, StockMovement, Customer, 
    Invoice, InvoiceItem, Payment, Delivery, Expense, 
    AiInsight, NotificationAlert
)

# Load environment variables
load_dotenv()

app = Flask(__name__)
_cors_origins = [
    o.strip() for o in os.getenv('CORS_ORIGINS', 'http://localhost:5173,http://127.0.0.1:5173').split(',') if o.strip()
]
CORS(app, resources={r"/api/*": {"origins": _cors_origins}})

# Flask Configuration
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL', 'sqlite:///database.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
_jwt_secret = os.getenv('JWT_SECRET_KEY')
if not _jwt_secret:
    if os.getenv('ENVIRONMENT', 'development').lower() == 'production':
        raise RuntimeError("JWT_SECRET_KEY is required in production. Set it in your environment or .env file.")
    # Development only: temporary random secret (logins reset when the server restarts)
    _jwt_secret = secrets.token_urlsafe(48)
    print("WARNING: JWT_SECRET_KEY is not set. Using a temporary development-only secret.")
app.config['SECRET_KEY'] = _jwt_secret

# Initialize DB
db.init_app(app)

# Helper function to initialize database tables
with app.app_context():
    db.create_all()

# --- JWT Authentication Middleware ---
def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        if 'Authorization' in request.headers:
            auth_header = request.headers['Authorization']
            if auth_header.startswith('Bearer '):
                token = auth_header.split(' ')[1]
        if not token:
            token = request.args.get('token')
        
        if not token:
            return jsonify({'message': 'Token is missing!'}), 401
        
        try:
            data = jwt.decode(token, app.config['SECRET_KEY'], algorithms=['HS256'])
            current_user = db.session.get(User, data['user_id'])
            if not current_user:
                return jsonify({'message': 'User not found!'}), 401
        except jwt.ExpiredSignatureError:
            return jsonify({'message': 'Token has expired!'}), 401
        except jwt.InvalidTokenError:
            return jsonify({'message': 'Invalid token!'}), 401
            
        return f(current_user, *args, **kwargs)
    return decorated


def get_current_shop(current_user):
    """Return the shop that belongs to the logged-in user.

    Admin users own a shop. Staff users must be attached to a shop through
    users.shop_id. This avoids the unsafe Shop.query.first() fallback that
    could expose another shop's data.
    """
    if not current_user:
        return None
    if current_user.role == 'admin':
        return Shop.query.filter_by(owner_id=current_user.id).first()
    if current_user.shop_id:
        return db.session.get(Shop, current_user.shop_id)
    return None


def require_shop(current_user):
    shop = get_current_shop(current_user)
    if not shop:
        return None, (jsonify({'message': 'Shop profile not found. Please complete shop setup or ask the owner to attach this staff account to a shop.'}), 400)
    return shop, None


def belongs_to_shop(obj, shop):
    return bool(obj and shop and getattr(obj, 'shop_id', None) == shop.id)


def get_owned(model, object_id, shop):
    if not object_id:
        return None
    obj = db.session.get(model, object_id)
    if not belongs_to_shop(obj, shop):
        return None
    return obj


def safe_float(value, default=0.0, field_name='value'):
    if value is None or value == '':
        return default
    try:
        return float(value)
    except (TypeError, ValueError):
        raise ValueError(f'Invalid {field_name}')


def safe_int(value, default=0, field_name='value'):
    if value is None or value == '':
        return default
    try:
        return int(value)
    except (TypeError, ValueError):
        raise ValueError(f'Invalid {field_name}')


def update_customer_category(cust):
    if not cust:
        return
    if cust.pending_amount > 1500.0:
        cust.category = 'pending_payment'
    elif cust.total_purchases > 10000.0:
        cust.category = 'high_value'
    else:
        cust.category = 'regular'

# --- AUTH ENDPOINTS ---

@app.route('/api/auth/register', methods=['POST'])
def register():
    data = request.get_json()
    username = data.get('username')
    password = data.get('password')
    # Public registration creates a shop-owner account. Staff accounts should be attached by the owner/admin.
    role = 'admin'
    
    if not username or not password:
        return jsonify({'message': 'Username and password are required!'}), 400
        
    existing_user = User.query.filter_by(username=username).first()
    if existing_user:
        return jsonify({'message': 'Username already exists!'}), 409
        
    new_user = User(username=username, role=role)
    new_user.set_password(password)
    db.session.add(new_user)
    db.session.commit()
    
    # Generate token immediately
    token = jwt.encode({
        'user_id': new_user.id,
        'exp': datetime.utcnow() + timedelta(hours=24)
    }, app.config['SECRET_KEY'], algorithm='HS256')
    
    return jsonify({
        'message': 'User registered successfully!',
        'token': token,
        'user': new_user.to_dict()
    }), 201

@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.get_json()
    username = data.get('username')
    password = data.get('password')
    
    if not username or not password:
        return jsonify({'message': 'Username and password are required!'}), 400
        
    user = User.query.filter_by(username=username).first()
    if not user or not user.verify_password(password):
        return jsonify({'message': 'Invalid username or password!'}), 401
        
    token = jwt.encode({
        'user_id': user.id,
        'exp': datetime.utcnow() + timedelta(hours=24)
    }, app.config['SECRET_KEY'], algorithm='HS256')
    
    return jsonify({
        'message': 'Logged in successfully!',
        'token': token,
        'user': user.to_dict()
    }), 200

@app.route('/api/auth/me', methods=['GET'])
@token_required
def get_me(current_user):
    shop = get_current_shop(current_user)
        
    return jsonify({
        'user': current_user.to_dict(),
        'shop': shop.to_dict() if shop else None
    }), 200


# --- SHOP SETTINGS ENDPOINTS ---

@app.route('/api/settings', methods=['GET'])
@token_required
def get_settings(current_user):
    shop = get_current_shop(current_user)
        
    if not shop:
        return jsonify({'message': 'Shop profile not found. Please set up your shop first.', 'shop': None}), 404
        
    return jsonify(shop.to_dict()), 200

@app.route('/api/settings', methods=['POST', 'PUT'])
@token_required
def save_settings(current_user):
    data = request.get_json()
    
    # Only admins can configure settings
    if current_user.role != 'admin':
        return jsonify({'message': 'Only shop owners can edit settings!'}), 403
        
    shop = Shop.query.filter_by(owner_id=current_user.id).first()
    
    if not shop:
        shop = Shop(owner_id=current_user.id, name=(data.get('name') or 'My Shop'))
        db.session.add(shop)
        db.session.flush()
    current_user.shop_id = shop.id
        
    shop.name = data.get('name', shop.name or 'My Shop')
    shop.address = data.get('address', shop.address)
    shop.phone = data.get('phone', shop.phone)
    shop.gst_number = data.get('gst_number', shop.gst_number)
    shop.invoice_prefix = data.get('invoice_prefix', shop.invoice_prefix or 'INV')
    shop.currency = data.get('currency', shop.currency or 'INR')
    try:
        shop.tax_percentage = safe_float(data.get('tax_percentage'), shop.tax_percentage or 18.0, 'tax percentage')
        shop.low_stock_threshold = safe_int(data.get('low_stock_threshold'), shop.low_stock_threshold or 10, 'low stock threshold')
    except ValueError as exc:
        return jsonify({'message': str(exc)}), 400
    
    db.session.commit()
    return jsonify({'message': 'Shop settings saved successfully!', 'shop': shop.to_dict()}), 200


# --- DASHBOARD ENDPOINT ---

@app.route('/api/dashboard/summary', methods=['GET'])
@token_required
def get_dashboard_summary(current_user):
    # Fetch shop
    shop = get_current_shop(current_user)
    if not shop:
        return jsonify({'message': 'Please complete shop setup.'}), 400

    today = datetime.utcnow().strftime("%Y-%m-%d")
    start_of_today = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    
    # Today's Sales
    today_invoices = Invoice.query.filter(Invoice.shop_id == shop.id, Invoice.created_at >= start_of_today).all()
    today_sales = sum(inv.grand_total for inv in today_invoices)
    
    # Today's Expenses
    today_expenses_records = Expense.query.filter(Expense.shop_id == shop.id, Expense.date == today).all()
    today_expenses = sum(exp.amount for exp in today_expenses_records)
    
    # Net Profit (sales profit minus expenses)
    today_invoice_profit = sum(inv.profit for inv in today_invoices)
    net_profit = today_invoice_profit - today_expenses
    
    # Pending Payments
    pending_invoices = Invoice.query.filter(Invoice.shop_id == shop.id, Invoice.pending_amount > 0).all()
    pending_payments = sum(inv.pending_amount for inv in pending_invoices)
    
    # Low stock items count
    low_stock_threshold = shop.low_stock_threshold
    low_stock_products = Product.query.filter(
        Product.shop_id == shop.id,
        Product.quantity <= db.case(
            (Product.low_stock_threshold != None, Product.low_stock_threshold),
            else_=low_stock_threshold
        )
    ).all()
    low_stock_count = len(low_stock_products)
    
    # Active deliveries count
    active_deliveries = Delivery.query.filter(
        Delivery.shop_id == shop.id,
        Delivery.status.in_(['pending', 'packed', 'out_for_delivery'])
    ).all()
    active_deliveries_count = len(active_deliveries)
    
    # Recent Invoices (limit 5)
    recent_invoices = Invoice.query.filter_by(shop_id=shop.id).order_by(Invoice.created_at.desc()).limit(5).all()
    recent_invoices_data = []
    for inv in recent_invoices:
        cust = db.session.get(Customer, inv.customer_id) if inv.customer_id else None
        recent_invoices_data.append({
            'id': inv.id,
            'invoice_number': inv.invoice_number,
            'customer_name': cust.name if cust else 'Walk-in Customer',
            'grand_total': inv.grand_total,
            'status': inv.status,
            'created_at': inv.created_at.isoformat()
        })
        
    # AI business tip (Get latest insight or a static tip)
    latest_insight = AiInsight.query.filter_by(shop_id=shop.id).order_by(AiInsight.created_at.desc()).first()
    ai_tip = latest_insight.content if latest_insight else "Welcome to VyaparFlow AI. Make sure to log your daily expenses and create invoices to generate smart profit-maximizing suggestions!"
    
    # Weekly Sales Chart Data (last 7 days)
    sales_chart_data = []
    for i in range(6, -1, -1):
        day_date = datetime.utcnow() - timedelta(days=i)
        day_str = day_date.strftime("%Y-%m-%d")
        day_label = day_date.strftime("%a") # e.g. Mon, Tue
        
        day_start = day_date.replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day_start + timedelta(days=1)
        
        day_invs = Invoice.query.filter(
            Invoice.shop_id == shop.id, 
            Invoice.created_at >= day_start,
            Invoice.created_at < day_end
        ).all()
        
        day_exps = Expense.query.filter(
            Expense.shop_id == shop.id,
            Expense.date == day_str
        ).all()
        
        sales_amt = sum(inv.grand_total for inv in day_invs)
        exps_amt = sum(exp.amount for exp in day_exps)
        prof_amt = sum(inv.profit for inv in day_invs) - exps_amt
        
        sales_chart_data.append({
            'date': day_str,
            'day': day_label,
            'sales': sales_amt,
            'expenses': exps_amt,
            'profit': prof_amt
        })
        
    # Inventory Category Breakdown Chart
    category_summary = db.session.query(
        Product.category, 
        db.func.count(Product.id).label('count'),
        db.func.sum(Product.quantity).label('total_qty')
    ).filter(Product.shop_id == shop.id).group_by(Product.category).all()
    
    inventory_chart_data = []
    for cat, count, total_qty in category_summary:
        inventory_chart_data.append({
            'category': cat or 'Uncategorized',
            'count': count,
            'quantity': total_qty or 0
        })

    return jsonify({
        'summary': {
            'today_sales': today_sales,
            'today_expenses': today_expenses,
            'net_profit': net_profit,
            'pending_payments': pending_payments,
            'low_stock_count': low_stock_count,
            'active_deliveries_count': active_deliveries_count,
            'ai_tip': ai_tip
        },
        'recent_invoices': recent_invoices_data,
        'sales_chart': sales_chart_data,
        'inventory_chart': inventory_chart_data
    }), 200


# --- PRODUCTS ENDPOINTS (CRUD) ---

@app.route('/api/products', methods=['GET'])
@token_required
def get_products(current_user):
    shop = get_current_shop(current_user)
    if not shop:
        return jsonify([])

    search = request.args.get('search', '')
    category = request.args.get('category', '')
    filter_type = request.args.get('filter', '') # 'low_stock', 'near_expiry', 'expired'
    
    query = Product.query.filter_by(shop_id=shop.id)
    
    if search:
        query = query.filter(Product.name.ilike(f'%{search}%') | Product.sku.ilike(f'%{search}%'))
    if category:
        query = query.filter_by(category=category)
        
    products = query.all()
    today = datetime.utcnow().strftime("%Y-%m-%d")
    near_expiry_limit = (datetime.utcnow() + timedelta(days=30)).strftime("%Y-%m-%d")
    
    result = []
    for prod in products:
        # Calculate thresholds
        threshold = prod.low_stock_threshold if prod.low_stock_threshold is not None else shop.low_stock_threshold
        is_low_stock = prod.quantity <= threshold
        
        is_expired = False
        is_near_expiry = False
        if prod.expiry_date:
            if prod.expiry_date <= today:
                is_expired = True
            elif prod.expiry_date <= near_expiry_limit:
                is_near_expiry = True
                
        # Filter matching
        if filter_type == 'low_stock' and not is_low_stock:
            continue
        if filter_type == 'expired' and not is_expired:
            continue
        if filter_type == 'near_expiry' and not is_near_expiry:
            continue
            
        prod_dict = prod.to_dict()
        prod_dict['is_low_stock'] = is_low_stock
        prod_dict['is_expired'] = is_expired
        prod_dict['is_near_expiry'] = is_near_expiry
        prod_dict['effective_threshold'] = threshold
        result.append(prod_dict)
        
    return jsonify(result), 200

@app.route('/api/products/movements', methods=['GET'])
@token_required
def get_stock_movements_api(current_user):
    shop = get_current_shop(current_user)
    if not shop:
        return jsonify([])
    # Query movements joining with product to get product details
    movements = StockMovement.query.join(Product).filter(Product.shop_id == shop.id).order_by(StockMovement.created_at.desc()).all()
    result = []
    for mov in movements:
        prod = db.session.get(Product, mov.product_id)
        d = mov.to_dict()
        d['product_name'] = prod.name if prod else 'Unknown Product'
        result.append(d)
    return jsonify(result), 200

@app.route('/api/products', methods=['POST'])
@token_required
def create_product(current_user):
    shop = get_current_shop(current_user)
    if not shop:
        return jsonify({'message': 'Shop profile not found!'}), 400
        
    data = request.get_json()
    name = data.get('name')
    category = data.get('category')
    sku = data.get('sku')
    try:
        cost_price = safe_float(data.get('cost_price'), 0.0, 'cost price')
        selling_price = safe_float(data.get('selling_price'), 0.0, 'selling price')
        quantity = safe_int(data.get('quantity'), 0, 'quantity')
    except ValueError as exc:
        return jsonify({'message': str(exc)}), 400
    low_stock_threshold = data.get('low_stock_threshold')
    supplier_name = data.get('supplier_name')
    expiry_date = data.get('expiry_date') # YYYY-MM-DD
    try:
        parsed_low_stock_threshold = safe_int(low_stock_threshold, 0, 'low stock threshold') if low_stock_threshold else None
    except ValueError as exc:
        return jsonify({'message': str(exc)}), 400
    
    if not name or not category or cost_price <= 0 or selling_price <= 0:
        return jsonify({'message': 'Product name, category, cost price and selling price are required!'}), 400
        
    if sku:
        existing = Product.query.filter_by(shop_id=shop.id, sku=sku).first()
        if existing:
            return jsonify({'message': f'Product SKU {sku} already exists!'}), 400

    new_prod = Product(
        shop_id=shop.id,
        name=name,
        category=category,
        sku=sku,
        cost_price=cost_price,
        selling_price=selling_price,
        quantity=quantity,
        low_stock_threshold=parsed_low_stock_threshold,
        supplier_name=supplier_name,
        expiry_date=expiry_date
    )
    db.session.add(new_prod)
    db.session.commit()
    
    # Log Stock Movement
    if quantity > 0:
        movement = StockMovement(
            product_id=new_prod.id,
            type='IN',
            quantity=quantity,
            reason='Initial Stocking'
        )
        db.session.add(movement)
        db.session.commit()
        
    # Trigger alert if stock matches low stock criteria
    threshold = new_prod.low_stock_threshold if new_prod.low_stock_threshold is not None else shop.low_stock_threshold
    if quantity <= threshold:
        alert = NotificationAlert(
            shop_id=shop.id,
            type='low_stock',
            message=f"Product {new_prod.name} is in low stock! ({new_prod.quantity} remaining)"
        )
        db.session.add(alert)
        db.session.commit()
        
    return jsonify(new_prod.to_dict()), 201

@app.route('/api/products/<int:id>', methods=['GET'])
@token_required
def get_product(current_user, id):
    shop, error = require_shop(current_user)
    if error:
        return error
    prod = get_owned(Product, id, shop)
    if not prod:
        return jsonify({'message': 'Product not found!'}), 404
    return jsonify(prod.to_dict()), 200

@app.route('/api/products/<int:id>', methods=['PUT'])
@token_required
def update_product(current_user, id):
    shop, error = require_shop(current_user)
    if error:
        return error
    prod = get_owned(Product, id, shop)
    if not prod:
        return jsonify({'message': 'Product not found!'}), 404
        
    data = request.get_json()
    old_qty = prod.quantity
    
    prod.name = data.get('name', prod.name)
    prod.category = data.get('category', prod.category)
    prod.sku = data.get('sku', prod.sku)
    try:
        prod.cost_price = safe_float(data.get('cost_price'), prod.cost_price, 'cost price')
        prod.selling_price = safe_float(data.get('selling_price'), prod.selling_price, 'selling price')
        new_qty = safe_int(data.get('quantity'), prod.quantity, 'quantity')
        prod.low_stock_threshold = safe_int(data.get('low_stock_threshold'), 0, 'low stock threshold') if data.get('low_stock_threshold') else None
    except ValueError as exc:
        return jsonify({'message': str(exc)}), 400
    prod.supplier_name = data.get('supplier_name', prod.supplier_name)
    prod.expiry_date = data.get('expiry_date', prod.expiry_date)
    
    prod.quantity = new_qty
    
    # Log stock movements if quantity was adjusted manually
    if new_qty != old_qty:
        qty_diff = abs(new_qty - old_qty)
        m_type = 'IN' if new_qty > old_qty else 'OUT'
        movement = StockMovement(
            product_id=prod.id,
            type=m_type,
            quantity=qty_diff,
            reason='Manual adjustment'
        )
        db.session.add(movement)
        
    db.session.commit()
    
    # Check alert threshold
    shop = db.session.get(Shop, prod.shop_id)
    threshold = prod.low_stock_threshold if prod.low_stock_threshold is not None else shop.low_stock_threshold
    if prod.quantity <= threshold:
        alert = NotificationAlert(
            shop_id=shop.id,
            type='low_stock',
            message=f"Product {prod.name} is low in stock ({prod.quantity} remaining) after update."
        )
        db.session.add(alert)
        db.session.commit()
        
    return jsonify(prod.to_dict()), 200

@app.route('/api/products/<int:id>', methods=['DELETE'])
@token_required
def delete_product(current_user, id):
    shop, error = require_shop(current_user)
    if error:
        return error
    prod = get_owned(Product, id, shop)
    if not prod:
        return jsonify({'message': 'Product not found!'}), 404
        
    # Remove related stock movements
    StockMovement.query.filter_by(product_id=prod.id).delete()
    db.session.delete(prod)
    db.session.commit()
    return jsonify({'message': 'Product deleted successfully!'}), 200


# --- CUSTOMERS ENDPOINTS (CRUD) ---

@app.route('/api/customers', methods=['GET'])
@token_required
def get_customers(current_user):
    shop = get_current_shop(current_user)
    if not shop:
        return jsonify([])
        
    customers = Customer.query.filter_by(shop_id=shop.id).all()
    return jsonify([c.to_dict() for c in customers]), 200

@app.route('/api/customers', methods=['POST'])
@token_required
def create_customer(current_user):
    shop = get_current_shop(current_user)
    if not shop:
        return jsonify({'message': 'Shop profile not found!'}), 400
        
    data = request.get_json()
    name = data.get('name')
    phone = data.get('phone')
    address = data.get('address')
    
    if not name:
        return jsonify({'message': 'Customer name is required!'}), 400
        
    cust = Customer(
        shop_id=shop.id,
        name=name,
        phone=phone,
        address=address,
        category='regular'
    )
    db.session.add(cust)
    db.session.commit()
    return jsonify(cust.to_dict()), 201

@app.route('/api/customers/<int:id>', methods=['GET'])
@token_required
def get_customer(current_user, id):
    shop, error = require_shop(current_user)
    if error:
        return error
    cust = get_owned(Customer, id, shop)
    if not cust:
        return jsonify({'message': 'Customer not found!'}), 404
        
    # Fetch invoice history
    invoices = Invoice.query.filter_by(customer_id=cust.id).order_by(Invoice.created_at.desc()).all()
    payments = Payment.query.filter_by(customer_id=cust.id).order_by(Payment.created_at.desc()).all()
    
    result = cust.to_dict()
    result['invoices'] = [inv.to_dict() for inv in invoices]
    result['payments'] = [p.to_dict() for p in payments]
    return jsonify(result), 200

@app.route('/api/customers/<int:id>', methods=['PUT'])
@token_required
def update_customer(current_user, id):
    shop, error = require_shop(current_user)
    if error:
        return error
    cust = get_owned(Customer, id, shop)
    if not cust:
        return jsonify({'message': 'Customer not found!'}), 404
        
    data = request.get_json()
    cust.name = data.get('name', cust.name)
    cust.phone = data.get('phone', cust.phone)
    cust.address = data.get('address', cust.address)
    cust.category = data.get('category', cust.category)
    
    db.session.commit()
    return jsonify(cust.to_dict()), 200

@app.route('/api/customers/<int:id>', methods=['DELETE'])
@token_required
def delete_customer(current_user, id):
    shop, error = require_shop(current_user)
    if error:
        return error
    cust = get_owned(Customer, id, shop)
    if not cust:
        return jsonify({'message': 'Customer not found!'}), 404
        
    # Unlink customer from invoices rather than cascading delete
    invoices = Invoice.query.filter_by(customer_id=cust.id).all()
    for inv in invoices:
        inv.customer_id = None
        
    Payment.query.filter_by(customer_id=cust.id).delete()
    db.session.delete(cust)
    db.session.commit()
    return jsonify({'message': 'Customer deleted successfully!'}), 200


# --- INVOICES ENDPOINTS ---

@app.route('/api/invoices', methods=['GET'])
@token_required
def get_invoices(current_user):
    shop = get_current_shop(current_user)
    if not shop:
        return jsonify([])
        
    invoices = Invoice.query.filter_by(shop_id=shop.id).order_by(Invoice.created_at.desc()).all()
    result = []
    for inv in invoices:
        cust = db.session.get(Customer, inv.customer_id) if inv.customer_id else None
        d = inv.to_dict()
        d['customer_name'] = cust.name if cust else 'Walk-in Customer'
        result.append(d)
    return jsonify(result), 200

@app.route('/api/invoices', methods=['POST'])
@token_required
def create_invoice(current_user):
    shop = get_current_shop(current_user)
    if not shop:
        return jsonify({'message': 'Shop profile not found!'}), 400
        
    data = request.get_json()
    customer_id = data.get('customer_id')
    items_data = data.get('items', []) # [{'product_id': 1, 'quantity': 2, 'discount': 0}]
    try:
        discount = safe_float(data.get('discount'), 0.0, 'discount')
        paid_amount = safe_float(data.get('paid_amount'), 0.0, 'paid amount')
    except ValueError as exc:
        return jsonify({'message': str(exc)}), 400
    payment_method = data.get('payment_method', 'cash')
    
    # Delivery info
    is_delivery = data.get('is_delivery', False)
    delivery_person = data.get('delivery_person', '')
    est_delivery_time = data.get('estimated_delivery_time', '')
    delivery_notes = data.get('delivery_notes', '')

    if not items_data:
        return jsonify({'message': 'Invoice must contain at least one item!'}), 400
    if customer_id:
        cust_check = get_owned(Customer, customer_id, shop)
        if not cust_check:
            return jsonify({'message': 'Customer not found for this shop!'}), 404
        
    # Generate Invoice Number
    # Format: Prefix-YYYYMMDD-Count
    today_str = datetime.utcnow().strftime("%Y%m%d")
    day_invoice_count = Invoice.query.filter(
        Invoice.shop_id == shop.id,
        Invoice.invoice_number.like(f"{shop.invoice_prefix}-{today_str}-%")
    ).count()
    invoice_number = f"{shop.invoice_prefix}-{today_str}-{str(day_invoice_count + 1).zfill(4)}"

    subtotal = 0.0
    total_tax = 0.0
    profit = 0.0
    
    invoice_items = []
    
    # Process items and validate stock
    for item in items_data:
        prod_id = item.get('product_id')
        try:
            qty = safe_int(item.get('quantity'), 1, 'item quantity')
        except ValueError as exc:
            return jsonify({'message': str(exc)}), 400
        if qty <= 0:
            return jsonify({'message': 'Item quantity must be positive!'}), 400
        
        prod = get_owned(Product, prod_id, shop)
        if not prod:
            return jsonify({'message': f'Product with ID {prod_id} not found!'}), 404
            
        if prod.quantity < qty:
            return jsonify({'message': f'Insufficient stock for product "{prod.name}". Available: {prod.quantity}, Requested: {qty}'}), 400
            
        # Pricing logic
        cost = prod.cost_price
        selling = prod.selling_price
        
        # Calculate GST for this item
        # If shop has a default GST, we calculate tax amount.
        # Selling price is tax-inclusive. Tax Amount = selling_price - (selling_price / (1 + tax_rate/100))
        tax_rate = shop.tax_percentage
        item_tax = selling - (selling / (1 + (tax_rate / 100)))
        item_tax_total = item_tax * qty
        
        item_total = selling * qty
        subtotal += item_total
        total_tax += item_tax_total
        profit += (selling - cost) * qty
        
        inv_item = InvoiceItem(
            product_id=prod.id,
            product_name=prod.name,
            quantity=qty,
            cost_price=cost,
            selling_price=selling,
            tax_amount=item_tax_total,
            total_price=item_total
        )
        invoice_items.append((prod, inv_item))

    # Grand Total
    grand_total = subtotal - discount
    # Adjust profit with discount
    profit -= discount
    
    # Calculate pending amount & status
    pending_amount = grand_total - paid_amount
    if pending_amount <= 0:
        status = 'paid'
        pending_amount = 0.0
    elif paid_amount == 0:
        status = 'unpaid'
    else:
        status = 'partially_paid'

    # Save Invoice
    new_invoice = Invoice(
        shop_id=shop.id,
        customer_id=customer_id,
        invoice_number=invoice_number,
        subtotal=subtotal,
        discount=discount,
        tax_amount=total_tax,
        grand_total=grand_total,
        profit=profit,
        paid_amount=paid_amount,
        pending_amount=pending_amount,
        status=status,
        payment_method=payment_method
    )
    db.session.add(new_invoice)
    db.session.commit() # Save first to get Invoice ID

    # Create Invoice Items and reduce stock
    for prod, item in invoice_items:
        item.invoice_id = new_invoice.id
        db.session.add(item)
        
        # Reduce quantity
        prod.quantity -= item.quantity
        
        # Log stock movement
        mov = StockMovement(
            product_id=prod.id,
            type='OUT',
            quantity=item.quantity,
            reason=f'Invoice #{invoice_number}'
        )
        db.session.add(mov)
        
        # Check low stock thresholds
        threshold = prod.low_stock_threshold if prod.low_stock_threshold is not None else shop.low_stock_threshold
        if prod.quantity <= threshold:
            alert = NotificationAlert(
                shop_id=shop.id,
                type='low_stock',
                message=f"Low Stock Alert: {prod.name} is down to {prod.quantity} units."
            )
            db.session.add(alert)

    # Log payment if any amount was paid upfront
    if paid_amount > 0 and customer_id:
        payment = Payment(
            invoice_id=new_invoice.id,
            customer_id=customer_id,
            amount=paid_amount,
            payment_method=payment_method,
            notes='Upfront payment'
        )
        db.session.add(payment)

    # Update Customer totals
    if customer_id:
        cust = db.session.get(Customer, customer_id)
        if cust:
            cust.total_purchases += grand_total
            cust.pending_amount += pending_amount
            cust.last_purchase_date = datetime.utcnow().strftime("%Y-%m-%d")
            
            # Recalculate customer category
            if cust.pending_amount > 1500.0:
                cust.category = 'pending_payment'
            elif cust.total_purchases > 10000.0:
                cust.category = 'high_value'
            else:
                cust.category = 'regular'

    # Create delivery entry if required
    if is_delivery:
        deliv = Delivery(
            invoice_id=new_invoice.id,
            shop_id=shop.id,
            delivery_person=delivery_person,
            status='pending',
            estimated_delivery_time=est_delivery_time,
            notes=delivery_notes,
            cash_collection_status='pending' if status != 'paid' and payment_method == 'cash' else 'n/a'
        )
        db.session.add(deliv)

    # Check negative profit alert
    if profit < 0:
        alert = NotificationAlert(
            shop_id=shop.id,
            type='negative_profit',
            message=f"Negative Profit Alert: Invoice #{invoice_number} resulted in loss of ₹{abs(profit):.2f}"
        )
        db.session.add(alert)

    db.session.commit()
    
    return jsonify(new_invoice.to_dict()), 201

@app.route('/api/invoices/<int:id>', methods=['GET'])
@token_required
def get_invoice_detail(current_user, id):
    shop, error = require_shop(current_user)
    if error:
        return error
    inv = get_owned(Invoice, id, shop)
    if not inv:
        return jsonify({'message': 'Invoice not found!'}), 404
        
    cust = db.session.get(Customer, inv.customer_id) if inv.customer_id else None
    
    # Items
    items = InvoiceItem.query.filter_by(invoice_id=inv.id).all()
    
    # Delivery
    delivery = Delivery.query.filter_by(invoice_id=inv.id).first()
    
    return jsonify({
        'invoice': inv.to_dict(),
        'customer': cust.to_dict() if cust else None,
        'items': [item.to_dict() for item in items],
        'delivery': delivery.to_dict() if delivery else None
    }), 200

@app.route('/api/invoices/<int:id>/status', methods=['PUT'])
@token_required
def update_invoice_status(current_user, id):
    # Only updates payment status manually (e.g. mark paid)
    shop, error = require_shop(current_user)
    if error:
        return error
    inv = get_owned(Invoice, id, shop)
    if not inv:
        return jsonify({'message': 'Invoice not found!'}), 404
        
    data = request.get_json()
    new_status = data.get('status') # 'paid', 'unpaid', 'partially_paid'
    try:
        amount = safe_float(data.get('amount'), 0.0, 'payment amount')
    except ValueError as exc:
        return jsonify({'message': str(exc)}), 400
    payment_method = data.get('payment_method', 'cash')
    
    if new_status == 'paid':
        # Log a payment for the remaining pending amount
        rem_pending = inv.pending_amount
        if rem_pending > 0 and inv.customer_id:
            payment = Payment(
                invoice_id=inv.id,
                customer_id=inv.customer_id,
                amount=rem_pending,
                payment_method=payment_method,
                notes='Full clearance payment'
            )
            db.session.add(payment)
            
            cust = db.session.get(Customer, inv.customer_id)
            if cust:
                cust.pending_amount -= rem_pending
                if cust.pending_amount < 0:
                    cust.pending_amount = 0.0
                    
        inv.paid_amount += inv.pending_amount
        inv.pending_amount = 0.0
        inv.status = 'paid'
        
    elif amount > 0:
        # Partial payment received
        if amount > inv.pending_amount:
            amount = inv.pending_amount
            
        if inv.customer_id:
            payment = Payment(
                invoice_id=inv.id,
                customer_id=inv.customer_id,
                amount=amount,
                payment_method=payment_method,
                notes='Partial clearance payment'
            )
            db.session.add(payment)
            
            cust = db.session.get(Customer, inv.customer_id)
            if cust:
                cust.pending_amount -= amount
                if cust.pending_amount < 0:
                    cust.pending_amount = 0.0
                    
        inv.paid_amount += amount
        inv.pending_amount -= amount
        
        if inv.pending_amount <= 0:
            inv.status = 'paid'
        else:
            inv.status = 'partially_paid'
            
    db.session.commit()
    return jsonify(inv.to_dict()), 200


# --- PAYMENTS ENDPOINTS ---

@app.route('/api/payments', methods=['GET'])
@token_required
def get_payments(current_user):
    shop = get_current_shop(current_user)
    if not shop:
        return jsonify([])
        
    # Join with customers & invoices to get details
    payments = Payment.query.join(Customer).filter(Customer.shop_id == shop.id).order_by(Payment.created_at.desc()).all()
    
    result = []
    for p in payments:
        cust = db.session.get(Customer, p.customer_id)
        inv = db.session.get(Invoice, p.invoice_id)
        d = p.to_dict()
        d['customer_name'] = cust.name if cust else 'Unknown'
        d['invoice_number'] = inv.invoice_number if inv else 'N/A'
        result.append(d)
        
    return jsonify(result), 200

@app.route('/api/payments', methods=['POST'])
@token_required
def receive_payment(current_user):
    shop, error = require_shop(current_user)
    if error:
        return error
    data = request.get_json()
    invoice_id = data.get('invoice_id')
    try:
        amount = safe_float(data.get('amount'), 0.0, 'payment amount')
    except ValueError as exc:
        return jsonify({'message': str(exc)}), 400
    payment_method = data.get('payment_method', 'cash')
    notes = data.get('notes', '')
    
    inv = get_owned(Invoice, invoice_id, shop)
    if not inv:
        return jsonify({'message': 'Invoice not found!'}), 404
        
    if amount <= 0:
        return jsonify({'message': 'Payment amount must be positive!'}), 400
        
    if amount > inv.pending_amount:
        return jsonify({'message': f'Amount exceeds outstanding balance of ₹{inv.pending_amount:.2f}'}), 400
        
    cust = db.session.get(Customer, inv.customer_id)
    if not cust:
        return jsonify({'message': 'Customer not found associated with this invoice!'}), 400
        
    # Record payment
    payment = Payment(
        invoice_id=inv.id,
        customer_id=cust.id,
        amount=amount,
        payment_method=payment_method,
        notes=notes
    )
    db.session.add(payment)
    
    # Adjust balances
    inv.paid_amount += amount
    inv.pending_amount -= amount
    if inv.pending_amount <= 0:
        inv.status = 'paid'
    else:
        inv.status = 'partially_paid'
        
    cust.pending_amount -= amount
    if cust.pending_amount < 0:
        cust.pending_amount = 0
        
    # Recalculate customer category
    if cust.pending_amount > 1500.0:
        cust.category = 'pending_payment'
    else:
        cust.category = 'regular'
        
    db.session.commit()
    return jsonify(payment.to_dict()), 201

@app.route('/api/payments/pending', methods=['GET'])
@token_required
def get_pending_payments(current_user):
    shop = get_current_shop(current_user)
    if not shop:
        return jsonify([])
        
    invoices = Invoice.query.filter(Invoice.shop_id == shop.id, Invoice.pending_amount > 0).order_by(Invoice.created_at.desc()).all()
    result = []
    for inv in invoices:
        cust = db.session.get(Customer, inv.customer_id) if inv.customer_id else None
        d = inv.to_dict()
        d['customer_name'] = cust.name if cust else 'Walk-in Customer'
        d['customer_phone'] = cust.phone if cust else ''
        result.append(d)
    return jsonify(result), 200


# --- EXPENSES ENDPOINTS ---

@app.route('/api/expenses', methods=['GET'])
@token_required
def get_expenses(current_user):
    shop = get_current_shop(current_user)
    if not shop:
        return jsonify([])
        
    expenses = Expense.query.filter_by(shop_id=shop.id).order_by(Expense.date.desc()).all()
    return jsonify([e.to_dict() for e in expenses]), 200

@app.route('/api/expenses', methods=['POST'])
@token_required
def create_expense(current_user):
    shop = get_current_shop(current_user)
    if not shop:
        return jsonify({'message': 'Shop profile not found!'}), 400
        
    data = request.get_json()
    try:
        amount = safe_float(data.get('amount'), 0.0, 'payment amount')
    except ValueError as exc:
        return jsonify({'message': str(exc)}), 400
    category = data.get('category')
    description = data.get('description', '')
    date = data.get('date', datetime.utcnow().strftime("%Y-%m-%d"))
    
    if amount <= 0 or not category:
        return jsonify({'message': 'Amount and Category are required!'}), 400
        
    expense = Expense(
        shop_id=shop.id,
        amount=amount,
        category=category,
        description=description,
        date=date
    )
    db.session.add(expense)
    db.session.commit()
    return jsonify(expense.to_dict()), 201

@app.route('/api/expenses/<int:id>', methods=['PUT'])
@token_required
def update_expense(current_user, id):
    shop, error = require_shop(current_user)
    if error:
        return error
    expense = get_owned(Expense, id, shop)
    if not expense:
        return jsonify({'message': 'Expense not found!'}), 404
        
    data = request.get_json()
    try:
        expense.amount = safe_float(data.get('amount'), expense.amount, 'expense amount')
    except ValueError as exc:
        return jsonify({'message': str(exc)}), 400
    expense.category = data.get('category', expense.category)
    expense.description = data.get('description', expense.description)
    expense.date = data.get('date', expense.date)
    
    db.session.commit()
    return jsonify(expense.to_dict()), 200

@app.route('/api/expenses/<int:id>', methods=['DELETE'])
@token_required
def delete_expense(current_user, id):
    shop, error = require_shop(current_user)
    if error:
        return error
    expense = get_owned(Expense, id, shop)
    if not expense:
        return jsonify({'message': 'Expense not found!'}), 404
        
    db.session.delete(expense)
    db.session.commit()
    return jsonify({'message': 'Expense deleted successfully!'}), 200


# --- DELIVERIES ENDPOINTS ---

@app.route('/api/deliveries', methods=['GET'])
@token_required
def get_deliveries(current_user):
    shop = get_current_shop(current_user)
    if not shop:
        return jsonify([])
        
    status = request.args.get('status', '')
    query = Delivery.query.filter_by(shop_id=shop.id)
    
    if status:
        query = query.filter_by(status=status)
        
    deliveries = query.order_by(Delivery.created_at.desc()).all()
    result = []
    for d in deliveries:
        inv = db.session.get(Invoice, d.invoice_id)
        cust = db.session.get(Customer, inv.customer_id) if (inv and inv.customer_id) else None
        
        item_dict = d.to_dict()
        item_dict['invoice_number'] = inv.invoice_number if inv else 'N/A'
        item_dict['customer_name'] = cust.name if cust else 'Walk-in Customer'
        item_dict['customer_phone'] = cust.phone if cust else ''
        item_dict['customer_address'] = cust.address if cust else ''
        item_dict['grand_total'] = inv.grand_total if inv else 0.0
        result.append(item_dict)
        
    return jsonify(result), 200

@app.route('/api/deliveries', methods=['POST'])
@token_required
def create_delivery(current_user):
    shop, error = require_shop(current_user)
    if error:
        return error
        
    data = request.get_json()
    invoice_id = data.get('invoice_id')
    delivery_person = data.get('delivery_person', 'Staff helper')
    est_time = data.get('estimated_delivery_time', '')
    notes = data.get('notes', '')
    
    inv = get_owned(Invoice, invoice_id, shop)
    if not inv:
        return jsonify({'message': 'Invoice not found!'}), 404
        
    # Check if delivery already exists
    existing = Delivery.query.filter_by(invoice_id=invoice_id).first()
    if existing:
        return jsonify({'message': 'Delivery already setup for this invoice!'}), 400
        
    delivery = Delivery(
        invoice_id=invoice_id,
        shop_id=shop.id,
        delivery_person=delivery_person,
        status='pending',
        estimated_delivery_time=est_time,
        notes=notes,
        cash_collection_status='pending' if inv.status != 'paid' and inv.payment_method == 'cash' else 'n/a'
    )
    db.session.add(delivery)
    db.session.commit()
    return jsonify(delivery.to_dict()), 201

@app.route('/api/deliveries/<int:id>/status', methods=['PUT'])
@token_required
def update_delivery_status(current_user, id):
    shop, error = require_shop(current_user)
    if error:
        return error
    delivery = get_owned(Delivery, id, shop)
    if not delivery:
        return jsonify({'message': 'Delivery record not found!'}), 404
        
    data = request.get_json()
    new_status = data.get('status') # 'pending', 'packed', 'out_for_delivery', 'delivered', 'cancelled'
    cash_status = data.get('cash_collection_status') # 'pending', 'collected', 'n/a'
    
    if new_status:
        delivery.status = new_status
        # If marked delivered and cash is collected, we update invoice as paid
        if new_status == 'delivered' and delivery.cash_collection_status == 'pending':
            delivery.cash_collection_status = 'collected'
            
        if new_status == 'delivered':
            # Mark COD invoice paid and record the actual remaining amount.
            inv = db.session.get(Invoice, delivery.invoice_id)
            if inv and inv.shop_id == shop.id and inv.status != 'paid':
                remaining_amount = max(0.0, inv.pending_amount)
                inv.paid_amount += remaining_amount
                inv.pending_amount = 0.0
                inv.status = 'paid'
                
                # Payment entry
                if inv.customer_id and remaining_amount > 0:
                    pay = Payment(
                        invoice_id=inv.id,
                        customer_id=inv.customer_id,
                        amount=remaining_amount,
                        payment_method='cash',
                        notes='Cash collected on delivery'
                    )
                    db.session.add(pay)
                    cust = db.session.get(Customer, inv.customer_id)
                    if cust and cust.shop_id == shop.id:
                        cust.pending_amount = max(0.0, cust.pending_amount - remaining_amount)
                        update_customer_category(cust)
                        cust.category = 'regular'
                        
    if cash_status:
        delivery.cash_collection_status = cash_status
        if cash_status == 'collected':
            inv = db.session.get(Invoice, delivery.invoice_id)
            if inv and inv.status != 'paid':
                inv.paid_amount = inv.grand_total
                inv.pending_amount = 0.0
                inv.status = 'paid'
                
    db.session.commit()
    return jsonify(delivery.to_dict()), 200


# --- ALERTS ENDPOINTS ---

@app.route('/api/alerts', methods=['GET'])
@token_required
def get_alerts(current_user):
    shop = get_current_shop(current_user)
    if not shop:
        return jsonify([])
        
    alerts = NotificationAlert.query.filter_by(shop_id=shop.id).order_by(NotificationAlert.created_at.desc()).all()
    return jsonify([a.to_dict() for a in alerts]), 200

@app.route('/api/alerts/<int:id>/read', methods=['PUT'])
@token_required
def mark_alert_read(current_user, id):
    shop, error = require_shop(current_user)
    if error:
        return error
    alert = get_owned(NotificationAlert, id, shop)
    if not alert:
        return jsonify({'message': 'Alert not found!'}), 404
        
    alert.read = True
    db.session.commit()
    return jsonify(alert.to_dict()), 200


# --- WHATSAPP DRAFTS ENDPOINTS ---

@app.route('/api/whatsapp/payment-reminder', methods=['POST'])
@token_required
def draft_payment_reminder(current_user):
    shop, error = require_shop(current_user)
    if error:
        return error
    data = request.get_json()
    invoice_id = data.get('invoice_id')
    
    inv = get_owned(Invoice, invoice_id, shop)
    if not inv:
        return jsonify({'message': 'Invoice not found!'}), 404
        
    cust = db.session.get(Customer, inv.customer_id)
    if not cust:
        return jsonify({'message': 'No customer found for this invoice!'}), 400
        
    shop_name = shop.name if shop else "Bharat Store"
    
    message = (
        f"Namaste {cust.name}, your pending payment of ₹{inv.pending_amount:.2f} "
        f"for invoice #{inv.invoice_number} is due. Please clear it soon via UPI or Cash. "
        f"Thank you - {shop_name}."
    )
    
    # Safe encoded link for WhatsApp Web
    encoded_text = requests.utils.quote(message)
    wa_link = f"https://web.whatsapp.com/send?phone=91{cust.phone}&text={encoded_text}"
    
    return jsonify({
        'message_draft': message,
        'link': wa_link,
        'phone': cust.phone,
        'customer_name': cust.name
    }), 200

@app.route('/api/whatsapp/delivery-update', methods=['POST'])
@token_required
def draft_delivery_update(current_user):
    shop, error = require_shop(current_user)
    if error:
        return error
    data = request.get_json()
    delivery_id = data.get('delivery_id')
    
    deliv = get_owned(Delivery, delivery_id, shop)
    if not deliv:
        return jsonify({'message': 'Delivery not found!'}), 404
        
    inv = db.session.get(Invoice, deliv.invoice_id)
    cust = db.session.get(Customer, inv.customer_id) if (inv and inv.customer_id) else None
    
    if not cust:
        return jsonify({'message': 'Customer not found!'}), 400
        
    shop_name = shop.name if shop else "Bharat Store"
    
    status_map = {
        'pending': 'under packing',
        'packed': 'packed and ready',
        'out_for_delivery': 'out for delivery now',
        'delivered': 'delivered successfully',
        'cancelled': 'cancelled'
    }
    
    message = (
        f"Namaste {cust.name}, your delivery order for invoice #{inv.invoice_number} "
        f"is {status_map.get(deliv.status, deliv.status)}. "
        f"Delivery Person: {deliv.delivery_person or 'Staff'}. "
        f"Thank you for shopping with us! - {shop_name}."
    )
    
    encoded_text = requests.utils.quote(message)
    wa_link = f"https://web.whatsapp.com/send?phone=91{cust.phone}&text={encoded_text}"
    
    return jsonify({
        'message_draft': message,
        'link': wa_link,
        'phone': cust.phone,
        'customer_name': cust.name
    }), 200

@app.route('/api/whatsapp/offer-message', methods=['POST'])
@token_required
def draft_offer_message(current_user):
    shop, error = require_shop(current_user)
    if error:
        return error
    data = request.get_json()
    customer_id = data.get('customer_id')
    template_type = data.get('template_type', 'offer') # 'offer', 'festival', 'reactivation'
    custom_offer = data.get('custom_offer', 'flat 10% off on all groceries!')
    
    cust = get_owned(Customer, customer_id, shop)
    if not cust:
        return jsonify({'message': 'Customer not found!'}), 404
        
    shop_name = shop.name if shop else "Bharat Store"
    
    if template_type == 'festival':
        message = (
            f"Namaste {cust.name}! Wishing you and your family a very happy and prosperous festival season. "
            f"To celebrate, {shop_name} is offering a special discount for you: {custom_offer}. "
            f"Visit our store today or order on call at {shop.phone or ''}."
        )
    elif template_type == 'reactivation':
        message = (
            f"Namaste {cust.name}, humne aapko bohot time se store par nahi dekha. We miss you! "
            f"Get a special discount of {custom_offer} on your next visit to {shop_name}. "
            f"Looking forward to serving you again."
        )
    else: # normal offer
        message = (
            f"Namaste {cust.name}! Special deal just for you from {shop_name}: "
            f"{custom_offer} valid till this weekend. Order now or visit us today!"
        )
        
    encoded_text = requests.utils.quote(message)
    wa_link = f"https://web.whatsapp.com/send?phone=91{cust.phone}&text={encoded_text}"
    
    return jsonify({
        'message_draft': message,
        'link': wa_link,
        'phone': cust.phone,
        'customer_name': cust.name
    }), 200

@app.route('/api/whatsapp/supplier-order', methods=['POST'])
@token_required
def draft_supplier_order(current_user):
    shop, error = require_shop(current_user)
    if error:
        return error
    data = request.get_json()
    product_id = data.get('product_id')
    try:
        order_qty = safe_int(data.get('order_qty'), 50, 'order quantity')
    except ValueError as exc:
        return jsonify({'message': str(exc)}), 400
    
    prod = get_owned(Product, product_id, shop)
    if not prod:
        return jsonify({'message': 'Product not found!'}), 404
        
    shop_name = shop.name if shop else "Bharat Store"
    
    message = (
        f"Hi {prod.supplier_name or 'Supplier'}, this is {shop_name}. "
        f"Please supply {order_qty} units of '{prod.name}' (SKU: {prod.sku or 'N/A'}) to our shop address. "
        f"Please send the bill details. Thanks!"
    )
    
    # Standard link (no phone number default since supplier phone isn't stored)
    encoded_text = requests.utils.quote(message)
    wa_link = f"https://web.whatsapp.com/send?text={encoded_text}"
    
    return jsonify({
        'message_draft': message,
        'link': wa_link,
        'supplier_name': prod.supplier_name or 'Supplier'
    }), 200


# --- REPORTS ENDPOINTS ---

@app.route('/api/reports/daily', methods=['GET'])
@token_required
def get_daily_report(current_user):
    shop = get_current_shop(current_user)
    if not shop:
        return jsonify({})
        
    date_str = request.args.get('date', datetime.utcnow().strftime("%Y-%m-%d"))
    
    try:
        dt = datetime.strptime(date_str, "%Y-%m-%d")
    except ValueError:
        return jsonify({'message': 'Invalid date format! Use YYYY-MM-DD'}), 400
        
    start_of_day = dt.replace(hour=0, minute=0, second=0, microsecond=0)
    end_of_day = start_of_day + timedelta(days=1)
    
    # Fetch Invoices & Payments for this day
    invoices = Invoice.query.filter(
        Invoice.shop_id == shop.id,
        Invoice.created_at >= start_of_day,
        Invoice.created_at < end_of_day
    ).all()
    
    payments = Payment.query.join(Invoice).filter(
        Invoice.shop_id == shop.id,
        Payment.created_at >= start_of_day,
        Payment.created_at < end_of_day
    ).all()
    
    expenses = Expense.query.filter(
        Expense.shop_id == shop.id,
        Expense.date == date_str
    ).all()
    
    total_sales = sum(inv.grand_total for inv in invoices)
    total_cost = sum(sum(item.cost_price * item.quantity for item in inv.items) for inv in invoices)
    gross_profit = sum(inv.profit for inv in invoices)
    total_expenses = sum(exp.amount for exp in expenses)
    net_profit = gross_profit - total_expenses
    
    pending_payments = sum(inv.pending_amount for inv in invoices)
    
    cash_received = sum(pay.amount for pay in payments if pay.payment_method == 'cash')
    online_received = sum(pay.amount for pay in payments if pay.payment_method == 'online')
    
    # Calculate top selling products
    item_summary = {}
    for inv in invoices:
        for item in inv.items:
            prod_name = item.product_name
            item_summary[prod_name] = item_summary.get(prod_name, 0) + item.quantity
            
    sorted_items = sorted(item_summary.items(), key=lambda x: x[1], reverse=True)
    top_selling = [{'product_name': x[0], 'quantity': x[1]} for x in sorted_items[:3]]
    low_performing = [{'product_name': x[0], 'quantity': x[1]} for x in sorted_items[-2:]] if sorted_items else []
    
    return jsonify({
        'date': date_str,
        'total_sales': total_sales,
        'total_cost': total_cost,
        'gross_profit': gross_profit,
        'expenses': total_expenses,
        'net_profit': net_profit,
        'pending_payments': pending_payments,
        'cash_received': cash_received,
        'online_received': online_received,
        'top_selling': top_selling,
        'low_performing': low_performing
    }), 200

@app.route('/api/reports/monthly', methods=['GET'])
@token_required
def get_monthly_report(current_user):
    shop = get_current_shop(current_user)
    if not shop:
        return jsonify([])
        
    year = int(request.args.get('year', datetime.utcnow().year))
    
    monthly_data = []
    for month in range(1, 13):
        # Calculate start and end of month
        start_date = datetime(year, month, 1)
        if month == 12:
            end_date = datetime(year + 1, 1, 1)
        else:
            end_date = datetime(year, month + 1, 1)
            
        month_invs = Invoice.query.filter(
            Invoice.shop_id == shop.id,
            Invoice.created_at >= start_date,
            Invoice.created_at < end_date
        ).all()
        
        # Expenses for this month
        month_str = f"{year}-{str(month).zfill(2)}"
        month_exps = Expense.query.filter(
            Expense.shop_id == shop.id,
            Expense.date.like(f"{month_str}-%")
        ).all()
        
        sales = sum(inv.grand_total for inv in month_invs)
        profit = sum(inv.profit for inv in month_invs)
        expenses = sum(exp.amount for exp in month_exps)
        
        monthly_data.append({
            'month': start_date.strftime("%B"),
            'month_num': month,
            'sales': sales,
            'profit': profit - expenses,
            'expenses': expenses
        })
        
    return jsonify(monthly_data), 200

@app.route('/api/reports/profit-loss', methods=['GET'])
@token_required
def get_profit_loss(current_user):
    shop = get_current_shop(current_user)
    if not shop:
        return jsonify({})
        
    start_date_str = request.args.get('start_date')
    end_date_str = request.args.get('end_date')
    
    if not start_date_str or not end_date_str:
        # Default to current month
        today = datetime.utcnow()
        start_date_str = today.replace(day=1).strftime("%Y-%m-%d")
        end_date_str = today.strftime("%Y-%m-%d")
        
    try:
        start_dt = datetime.strptime(start_date_str, "%Y-%m-%d")
        end_dt = datetime.strptime(end_date_str, "%Y-%m-%d") + timedelta(days=1)
    except ValueError:
        return jsonify({'message': 'Invalid date format! Use YYYY-MM-DD'}), 400
        
    invoices = Invoice.query.filter(
        Invoice.shop_id == shop.id,
        Invoice.created_at >= start_dt,
        Invoice.created_at < end_dt
    ).all()
    
    expenses = Expense.query.filter(
        Expense.shop_id == shop.id,
        Expense.date >= start_date_str,
        Expense.date <= end_date_str
    ).all()
    
    total_sales = sum(inv.grand_total for inv in invoices)
    sales_profit = sum(inv.profit for inv in invoices)
    total_expenses = sum(exp.amount for exp in expenses)
    net_profit = sales_profit - total_expenses
    
    # Categorised expenses
    cat_expenses = {}
    for exp in expenses:
        cat_expenses[exp.category] = cat_expenses.get(exp.category, 0.0) + exp.amount
        
    return jsonify({
        'start_date': start_date_str,
        'end_date': end_date_str,
        'total_sales': total_sales,
        'sales_profit': sales_profit,
        'total_expenses': total_expenses,
        'net_profit': net_profit,
        'expense_breakdown': cat_expenses
    }), 200


# --- AI ADVICE ENGINE ---

@app.route('/api/ai/insights', methods=['GET'])
@token_required
def get_insights(current_user):
    shop = get_current_shop(current_user)
    if not shop:
        return jsonify([])
        
    insights = AiInsight.query.filter_by(shop_id=shop.id).order_by(AiInsight.created_at.desc()).all()
    return jsonify([ins.to_dict() for ins in insights]), 200

@app.route('/api/ai/generate-advice', methods=['POST'])
@token_required
def generate_advice(current_user):
    shop = get_current_shop(current_user)
    if not shop:
        return jsonify({'message': 'Shop profile not found!'}), 400
        
    # Gather shop details for rule-based analysis or LLM prompt
    products = Product.query.filter_by(shop_id=shop.id).all()
    invoices = Invoice.query.filter_by(shop_id=shop.id).all()
    expenses = Expense.query.filter_by(shop_id=shop.id).all()
    customers = Customer.query.filter_by(shop_id=shop.id).all()
    
    # Metrics
    low_stock = [p for p in products if p.quantity <= (p.low_stock_threshold or shop.low_stock_threshold)]
    pending_payments = sum(inv.pending_amount for inv in invoices)
    total_expenses = sum(exp.amount for exp in expenses)
    total_sales = sum(inv.grand_total for inv in invoices)
    
    # Top product
    prod_sales = {}
    for inv in invoices:
        items = InvoiceItem.query.filter_by(invoice_id=inv.id).all()
        for item in items:
            prod_sales[item.product_name] = prod_sales.get(item.product_name, 0) + item.quantity
    top_prod = max(prod_sales, key=prod_sales.get) if prod_sales else None

    # Check for GEMINI API key
    gemini_key = os.getenv('GEMINI_API_KEY')
    advice_texts = []
    
    if gemini_key:
        # Construct LLM prompt
        prompt = (
            f"Analyze this Indian Kirana store named '{shop.name}' and output 3 business insights. "
            f"Store data: Total Sales ₹{total_sales:.2f}, Total Expenses ₹{total_expenses:.2f}, "
            f"Outstanding Customer Payments ₹{pending_payments:.2f}. "
            f"Low stock products count: {len(low_stock)}. "
            f"Top selling product: {top_prod or 'N/A'}. "
            f"Generate concrete, practical advice in a supportive tone. "
            f"For example, recommend restocking low items, sending reminders, or reviewing high expense items. "
            f"Format as single sentences per point."
        )
        try:
            gemini_model = os.getenv('GEMINI_MODEL', 'gemini-flash-latest')
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{gemini_model}:generateContent"
            res = requests.post(
                url,
                headers={"x-goog-api-key": gemini_key},
                json={"contents": [{"parts": [{"text": prompt}]}]},
                timeout=8,
            )
            
            if res.status_code != 200:
                print(f"Gemini API returned status {res.status_code}; using rule-based advice instead.")
            if res.status_code == 200:
                text = res.json()['candidates'][0]['content']['parts'][0]['text']
                # Split lines
                for line in text.split('\n'):
                    line_clean = line.strip('* -')
                    if len(line_clean) > 20:
                        advice_texts.append(line_clean)
        except Exception as e:
            # Fall back to rule-based on error
            print(f"Gemini API error: {e}")
            
    # Rule-Based Advisor Fallback
    if not advice_texts:
        if len(low_stock) > 0:
            item_list = ", ".join([p.name for p in low_stock[:2]])
            advice_texts.append(f"Your stock for {item_list} is below the safety threshold. Consider restocking before the weekend rush.")
            
        if pending_payments > 2000.0:
            advice_texts.append(f"Outstanding pending payments stand at ₹{pending_payments:.2f}. Use the WhatsApp Draft system to politely remind customers with pending dues.")
            
        if total_expenses > (0.4 * total_sales) and total_sales > 0:
            advice_texts.append(f"Your expenses (₹{total_expenses:.2f}) are relatively high compared to sales. Review utility bills and transport costs to optimize margins.")
            
        if top_prod:
            advice_texts.append(f"'{top_prod}' is currently your best-selling product. Ensure your shelf has prime placement for this item and it never runs out of stock.")
            
        if not advice_texts:
            advice_texts.append("Sales are steady! Keep logging invoices and expenses to gather richer analytics for AI tips.")

    # Save to database
    saved_insights = []
    for advice in advice_texts[:3]: # Keep top 3
        insight = AiInsight(
            shop_id=shop.id,
            insight_type='sales',
            content=advice
        )
        db.session.add(insight)
        saved_insights.append(insight)
        
    db.session.commit()
    return jsonify([ins.to_dict() for ins in saved_insights]), 200


# --- PDF INVOICE GENERATOR ---

@app.route('/api/invoices/<int:id>/pdf', methods=['GET'])
@token_required
def download_invoice_pdf(current_user, id):
    shop_ctx, error = require_shop(current_user)
    if error:
        return error
    inv = get_owned(Invoice, id, shop_ctx)
    if not inv:
        return "Invoice not found", 404
        
    shop = db.session.get(Shop, inv.shop_id)
    cust = db.session.get(Customer, inv.customer_id) if inv.customer_id else None
    items = InvoiceItem.query.filter_by(invoice_id=inv.id).all()
    
    # Set up PDF document
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, rightMargin=36, leftMargin=36, topMargin=36, bottomMargin=36)
    story = []
    
    styles = getSampleStyleSheet()
    
    # Custom colors
    primary_color = colors.HexColor("#6B46C1") # Purple Accent
    text_dark = colors.HexColor("#2D3748")
    bg_light = colors.HexColor("#F7FAFC")
    
    # Custom styles
    title_style = ParagraphStyle(
        'InvoiceTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=24,
        textColor=primary_color,
        spaceAfter=6
    )
    
    shop_title_style = ParagraphStyle(
        'ShopTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=18,
        textColor=text_dark,
        spaceAfter=4
    )
    
    regular_style = ParagraphStyle(
        'Regular',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        textColor=text_dark,
        spaceAfter=2
    )
    
    bold_style = ParagraphStyle(
        'Bold',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        textColor=text_dark,
        spaceAfter=2
    )

    header_cell_style = ParagraphStyle(
        'HeaderCell',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        textColor=colors.white
    )

    # 1. Document Title / Brand Header
    header_data = [
        [
            Paragraph(shop.name if shop else "Bharat Grocery Store", shop_title_style),
            Paragraph("TAX INVOICE", title_style)
        ],
        [
            Paragraph(f"{shop.address if shop else ''}<br/>Phone: {shop.phone if shop else ''}<br/>GST: {shop.gst_number if (shop and shop.gst_number) else 'N/A'}", regular_style),
            Paragraph(f"Invoice No: <b>{inv.invoice_number}</b><br/>Date: {inv.created_at.strftime('%d-%b-%Y')}<br/>Payment Status: <b>{inv.status.upper()}</b>", regular_style)
        ]
    ]
    
    header_table = Table(header_data, colWidths=[3.5*inch, 3.5*inch])
    header_table.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('ALIGN', (1,0), (1,-1), 'RIGHT'),
    ]))
    story.append(header_table)
    story.append(Spacer(1, 15))
    story.append(HRFlowable(width="100%", thickness=1, color=primary_color, spaceBefore=5, spaceAfter=15))
    
    # 2. Bill To / Customer Details
    cust_name = cust.name if cust else "Walk-in Customer"
    cust_phone = cust.phone if cust else "N/A"
    cust_address = cust.address if cust else "N/A"
    
    customer_data = [
        [Paragraph("<b>BILL TO:</b>", bold_style), Paragraph("<b>PAYMENT INFO:</b>", bold_style)],
        [Paragraph(f"Name: {cust_name}", regular_style), Paragraph(f"Payment Method: {inv.payment_method.capitalize()}", regular_style)],
        [Paragraph(f"Phone: {cust_phone}", regular_style), Paragraph(f"Paid Amount: ₹{inv.paid_amount:.2f}", regular_style)],
        [Paragraph(f"Address: {cust_address}", regular_style), Paragraph(f"Pending Amount: ₹{inv.pending_amount:.2f}", regular_style)]
    ]
    customer_table = Table(customer_data, colWidths=[3.5*inch, 3.5*inch])
    customer_table.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ]))
    story.append(customer_table)
    story.append(Spacer(1, 20))
    
    # 3. Items Table
    table_data = [[
        Paragraph("S.No.", header_cell_style),
        Paragraph("Product Description", header_cell_style),
        Paragraph("Qty", header_cell_style),
        Paragraph("Rate (₹)", header_cell_style),
        Paragraph("Tax (₹)", header_cell_style),
        Paragraph("Total (₹)", header_cell_style)
    ]]
    
    for idx, item in enumerate(items, 1):
        rate = item.selling_price
        tax = item.tax_amount
        table_data.append([
            Paragraph(str(idx), regular_style),
            Paragraph(item.product_name, regular_style),
            Paragraph(str(item.quantity), regular_style),
            Paragraph(f"{rate:.2f}", regular_style),
            Paragraph(f"{tax:.2f}", regular_style),
            Paragraph(f"{item.total_price:.2f}", regular_style)
        ])
        
    items_table = Table(table_data, colWidths=[0.5*inch, 3.0*inch, 0.7*inch, 0.9*inch, 0.9*inch, 1.0*inch])
    items_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), primary_color),
        ('ALIGN', (0,0), (-1,0), 'LEFT'),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('BOTTOMPADDING', (0,0), (-1,0), 6),
        ('TOPPADDING', (0,0), (-1,0), 6),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [bg_light, colors.white]),
        ('GRID', (0,0), (-1,-1), 0.5, colors.lightgrey),
        ('BOTTOMPADDING', (0,1), (-1,-1), 5),
        ('TOPPADDING', (0,1), (-1,-1), 5),
    ]))
    story.append(items_table)
    story.append(Spacer(1, 15))
    
    # 4. Total Calculation Box
    totals_data = [
        ["", Paragraph("Subtotal:", bold_style), Paragraph(f"₹{inv.subtotal:.2f}", regular_style)],
        ["", Paragraph("Discount:", bold_style), Paragraph(f"- ₹{inv.discount:.2f}", regular_style)],
        ["", Paragraph("GST included:", bold_style), Paragraph(f"₹{inv.tax_amount:.2f}", regular_style)],
        ["", Paragraph("Grand Total:", bold_style), Paragraph(f"₹{inv.grand_total:.2f}", bold_style)],
        ["", Paragraph("Paid Amount:", bold_style), Paragraph(f"₹{inv.paid_amount:.2f}", regular_style)],
        ["", Paragraph("Outstanding Balance:", bold_style), Paragraph(f"₹{inv.pending_amount:.2f}", bold_style)]
    ]
    totals_table = Table(totals_data, colWidths=[4.2*inch, 1.6*inch, 1.2*inch])
    totals_table.setStyle(TableStyle([
        ('ALIGN', (1,0), (1,-1), 'RIGHT'),
        ('ALIGN', (2,0), (2,-1), 'RIGHT'),
        ('LINEBELOW', (1,3), (2,3), 1, primary_color),
        ('LINEBELOW', (1,5), (2,5), 1.5, primary_color),
    ]))
    story.append(totals_table)
    story.append(Spacer(1, 30))
    
    # 5. Thank You footer
    thank_you_style = ParagraphStyle(
        'ThankYou',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=12,
        textColor=primary_color,
        alignment=1, # Center
        spaceAfter=15
    )
    story.append(Paragraph("Dhanyawaad! Thank you for your business!", thank_you_style))
    story.append(Paragraph("System generated Invoice. No signature required.", ParagraphStyle('FooterSubtitle', parent=styles['Normal'], fontSize=8, textColor=colors.grey, alignment=1)))
    
    # Build Document
    doc.build(story)
    
    buffer.seek(0)
    return send_file(
        buffer, 
        mimetype='application/pdf', 
        as_attachment=True, 
        download_name=f"Invoice_{inv.invoice_number}.pdf"
    )


# --- EXPORT REPORTS ENDPOINTS ---

@app.route('/api/reports/export/csv', methods=['GET'])
@token_required
def export_report_csv(current_user):
    shop, error = require_shop(current_user)
    if error:
        return error
    # Downloads current shop product inventory value as CSV
    products = Product.query.filter_by(shop_id=shop.id).all()
    
    si = StringIO()
    cw = csv.writer(si)
    cw.writerow(['Product ID', 'SKU', 'Name', 'Category', 'Quantity', 'Cost Price (INR)', 'Selling Price (INR)', 'Total Value (INR)'])
    
    for prod in products:
        cw.writerow([
            prod.id, 
            prod.sku or 'N/A', 
            prod.name, 
            prod.category, 
            prod.quantity, 
            prod.cost_price, 
            prod.selling_price, 
            prod.quantity * prod.selling_price
        ])
        
    output = si.getvalue()
    si.close()
    
    return send_file(
        BytesIO(output.encode('utf-8')),
        mimetype='text/csv',
        as_attachment=True,
        download_name='VyaparFlow_Inventory_Value.csv'
    )

@app.route('/api/reports/export/pdf', methods=['GET'])
@token_required
def export_report_pdf(current_user):
    # Exports a daily and monthly profit-loss overview for the current shop
    shop, error = require_shop(current_user)
    if error:
        return error
    products = Product.query.filter_by(shop_id=shop.id).all()
    invoices = Invoice.query.filter_by(shop_id=shop.id).all()
    expenses = Expense.query.filter_by(shop_id=shop.id).all()
    
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, rightMargin=36, leftMargin=36, topMargin=36, bottomMargin=36)
    story = []
    
    styles = getSampleStyleSheet()
    primary_color = colors.HexColor("#6B46C1")
    text_dark = colors.HexColor("#2D3748")
    
    title_style = ParagraphStyle(
        'DocTitle', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=20, textColor=primary_color, spaceAfter=8
    )
    regular_style = ParagraphStyle('Regular', parent=styles['Normal'], fontName='Helvetica', fontSize=10, textColor=text_dark, spaceAfter=3)
    bold_style = ParagraphStyle('Bold', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=11, textColor=text_dark, spaceAfter=3)
    
    story.append(Paragraph(f"Business Summary Report - {shop.name if shop else 'Bharat Grocery Store'}", title_style))
    story.append(Paragraph(f"Generated on: {datetime.utcnow().strftime('%d-%b-%Y %H:%M UTC')}", regular_style))
    story.append(HRFlowable(width="100%", thickness=1, color=primary_color, spaceBefore=5, spaceAfter=15))
    
    # Financial indicators
    total_sales = sum(inv.grand_total for inv in invoices)
    total_profit = sum(inv.profit for inv in invoices)
    total_expenses = sum(exp.amount for exp in expenses)
    net = total_profit - total_expenses
    
    summary_data = [
        [Paragraph("<b>Financial Indicator</b>", bold_style), Paragraph("<b>Value (INR)</b>", bold_style)],
        [Paragraph("Total Revenue/Sales:", regular_style), Paragraph(f"₹{total_sales:.2f}", regular_style)],
        [Paragraph("Sales Gross Profit:", regular_style), Paragraph(f"₹{total_profit:.2f}", regular_style)],
        [Paragraph("Total Shop Expenses:", regular_style), Paragraph(f"₹{total_expenses:.2f}", regular_style)],
        [Paragraph("<b>Net Operating Profit:</b>", bold_style), Paragraph(f"<b>₹{net:.2f}</b>", bold_style)]
    ]
    summary_table = Table(summary_data, colWidths=[4.0*inch, 3.0*inch])
    summary_table.setStyle(TableStyle([
        ('GRID', (0,0), (-1,-1), 0.5, colors.lightgrey),
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#F7FAFC")),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#F7FAFC")]),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ('TOPPADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(Paragraph("<b>1. Financial Summary Overview</b>", bold_style))
    story.append(Spacer(1, 5))
    story.append(summary_table)
    story.append(Spacer(1, 20))
    
    # Inventory Summary
    total_items = len(products)
    total_qty = sum(p.quantity for p in products)
    total_inv_value = sum(p.quantity * p.selling_price for p in products)
    
    inv_data = [
        [Paragraph("<b>Inventory Metric</b>", bold_style), Paragraph("<b>Detail</b>", bold_style)],
        [Paragraph("Unique Products in Stock:", regular_style), Paragraph(str(total_items), regular_style)],
        [Paragraph("Total Physical Stock Count:", regular_style), Paragraph(f"{total_qty} units", regular_style)],
        [Paragraph("Auto-calculated Selling Value:", regular_style), Paragraph(f"₹{total_inv_value:.2f}", regular_style)]
    ]
    inv_table = Table(inv_data, colWidths=[4.0*inch, 3.0*inch])
    inv_table.setStyle(TableStyle([
        ('GRID', (0,0), (-1,-1), 0.5, colors.lightgrey),
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#F7FAFC")),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#F7FAFC")]),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ('TOPPADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(Paragraph("<b>2. Inventory & Stock Valuation</b>", bold_style))
    story.append(Spacer(1, 5))
    story.append(inv_table)
    story.append(Spacer(1, 30))
    
    story.append(Paragraph("This is a system-generated analytics report compiled by VyaparFlow AI.", ParagraphStyle('Footer', parent=styles['Normal'], fontSize=8, textColor=colors.grey, alignment=1)))
    
    doc.build(story)
    buffer.seek(0)
    return send_file(
        buffer,
        mimetype='application/pdf',
        as_attachment=True,
        download_name='VyaparFlow_Business_Summary.pdf'
    )


# --- MAIN TRIGGER ---

if __name__ == '__main__':
    app.run(debug=os.getenv('FLASK_DEBUG') == '1', port=5000)
