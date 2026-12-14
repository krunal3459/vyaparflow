
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
import hashlib
import secrets

db = SQLAlchemy()

# Custom password helper using hashlib PBKDF2-SHA256
# to prevent any C-compilation errors with bcrypt on Windows
def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    key = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt.encode('utf-8'), 100000)
    return f"{salt}:{key.hex()}"

def check_password(password: str, hashed: str) -> bool:
    try:
        salt, key_hex = hashed.split(':')
        key = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt.encode('utf-8'), 100000)
        return key.hex() == key_hex
    except Exception:
        return False


class User(db.Model):
    __tablename__ = 'users'
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    role = db.Column(db.String(20), default='admin')  # 'admin' or 'staff'
    shop_id = db.Column(db.Integer, db.ForeignKey('shops.id'), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def set_password(self, password):
        self.password_hash = hash_password(password)

    def verify_password(self, password):
        return check_password(password, self.password_hash)

    def to_dict(self):
        return {
            'id': self.id,
            'username': self.username,
            'role': self.role,
            'shop_id': self.shop_id,
            'created_at': self.created_at.isoformat()
        }


class Shop(db.Model):
    __tablename__ = 'shops'
    id = db.Column(db.Integer, primary_key=True)
    owner_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    name = db.Column(db.String(120), nullable=False)
    address = db.Column(db.String(255))
    phone = db.Column(db.String(20))
    gst_number = db.Column(db.String(50), nullable=True)
    invoice_prefix = db.Column(db.String(10), default='INV')
    currency = db.Column(db.String(10), default='INR')
    tax_percentage = db.Column(db.Float, default=18.0)  # GST
    low_stock_threshold = db.Column(db.Integer, default=10)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'owner_id': self.owner_id,
            'name': self.name,
            'address': self.address,
            'phone': self.phone,
            'gst_number': self.gst_number,
            'invoice_prefix': self.invoice_prefix,
            'currency': self.currency,
            'tax_percentage': self.tax_percentage,
            'low_stock_threshold': self.low_stock_threshold,
            'created_at': self.created_at.isoformat()
        }


class Product(db.Model):
    __tablename__ = 'products'
    id = db.Column(db.Integer, primary_key=True)
    shop_id = db.Column(db.Integer, db.ForeignKey('shops.id'), nullable=False)
    name = db.Column(db.String(120), nullable=False)
    category = db.Column(db.String(100), nullable=False)
    sku = db.Column(db.String(50), nullable=True)
    cost_price = db.Column(db.Float, nullable=False)
    selling_price = db.Column(db.Float, nullable=False)
    quantity = db.Column(db.Integer, default=0)
    low_stock_threshold = db.Column(db.Integer, nullable=True)  # Overrides shop setting if set
    supplier_name = db.Column(db.String(100))
    expiry_date = db.Column(db.String(10), nullable=True)  # YYYY-MM-DD
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'shop_id': self.shop_id,
            'name': self.name,
            'category': self.category,
            'sku': self.sku,
            'cost_price': self.cost_price,
            'selling_price': self.selling_price,
            'quantity': self.quantity,
            'low_stock_threshold': self.low_stock_threshold,
            'supplier_name': self.supplier_name,
            'expiry_date': self.expiry_date,
            'created_at': self.created_at.isoformat()
        }


class StockMovement(db.Model):
    __tablename__ = 'stock_movements'
    id = db.Column(db.Integer, primary_key=True)
    product_id = db.Column(db.Integer, db.ForeignKey('products.id'), nullable=False)
    type = db.Column(db.String(10), nullable=False)  # 'IN' or 'OUT'
    quantity = db.Column(db.Integer, nullable=False)
    reason = db.Column(db.String(100))  # 'purchase', 'sale', 'adjustment', 'return', 'expired'
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'product_id': self.product_id,
            'type': self.type,
            'quantity': self.quantity,
            'reason': self.reason,
            'created_at': self.created_at.isoformat()
        }


class Customer(db.Model):
    __tablename__ = 'customers'
    id = db.Column(db.Integer, primary_key=True)
    shop_id = db.Column(db.Integer, db.ForeignKey('shops.id'), nullable=False)
    name = db.Column(db.String(100), nullable=False)
    phone = db.Column(db.String(20))
    address = db.Column(db.String(255))
    total_purchases = db.Column(db.Float, default=0.0)
    pending_amount = db.Column(db.Float, default=0.0)
    last_purchase_date = db.Column(db.String(10), nullable=True)  # YYYY-MM-DD
    category = db.Column(db.String(50), default='regular')  # 'regular', 'high_value', 'inactive', 'pending_payment'
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'shop_id': self.shop_id,
            'name': self.name,
            'phone': self.phone,
            'address': self.address,
            'total_purchases': self.total_purchases,
            'pending_amount': self.pending_amount,
            'last_purchase_date': self.last_purchase_date,
            'category': self.category,
            'created_at': self.created_at.isoformat()
        }


class Invoice(db.Model):
    __tablename__ = 'invoices'
    id = db.Column(db.Integer, primary_key=True)
    shop_id = db.Column(db.Integer, db.ForeignKey('shops.id'), nullable=False)
    customer_id = db.Column(db.Integer, db.ForeignKey('customers.id'), nullable=True)
    invoice_number = db.Column(db.String(50), nullable=False)
    subtotal = db.Column(db.Float, nullable=False)
    discount = db.Column(db.Float, default=0.0)
    tax_amount = db.Column(db.Float, default=0.0)
    grand_total = db.Column(db.Float, nullable=False)
    profit = db.Column(db.Float, default=0.0)
    paid_amount = db.Column(db.Float, default=0.0)
    pending_amount = db.Column(db.Float, default=0.0)
    status = db.Column(db.String(30), default='unpaid')  # 'paid', 'unpaid', 'partially_paid'
    payment_method = db.Column(db.String(30), default='cash')  # 'cash', 'online', 'mix'
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    items = db.relationship('InvoiceItem', backref='invoice', lazy=True, cascade="all, delete-orphan")

    def to_dict(self):
        return {
            'id': self.id,
            'shop_id': self.shop_id,
            'customer_id': self.customer_id,
            'invoice_number': self.invoice_number,
            'subtotal': self.subtotal,
            'discount': self.discount,
            'tax_amount': self.tax_amount,
            'grand_total': self.grand_total,
            'profit': self.profit,
            'paid_amount': self.paid_amount,
            'pending_amount': self.pending_amount,
            'status': self.status,
            'payment_method': self.payment_method,
            'created_at': self.created_at.isoformat()
        }


class InvoiceItem(db.Model):
    __tablename__ = 'invoice_items'
    id = db.Column(db.Integer, primary_key=True)
    invoice_id = db.Column(db.Integer, db.ForeignKey('invoices.id'), nullable=False)
    product_id = db.Column(db.Integer, db.ForeignKey('products.id'), nullable=True)
    product_name = db.Column(db.String(120), nullable=False)
    quantity = db.Column(db.Integer, nullable=False)
    cost_price = db.Column(db.Float, nullable=False)
    selling_price = db.Column(db.Float, nullable=False)
    tax_amount = db.Column(db.Float, default=0.0)
    total_price = db.Column(db.Float, nullable=False)

    def to_dict(self):
        return {
            'id': self.id,
            'invoice_id': self.invoice_id,
            'product_id': self.product_id,
            'product_name': self.product_name,
            'quantity': self.quantity,
            'cost_price': self.cost_price,
            'selling_price': self.selling_price,
            'tax_amount': self.tax_amount,
            'total_price': self.total_price
        }


class Payment(db.Model):
    __tablename__ = 'payments'
    id = db.Column(db.Integer, primary_key=True)
    invoice_id = db.Column(db.Integer, db.ForeignKey('invoices.id'), nullable=False)
    customer_id = db.Column(db.Integer, db.ForeignKey('customers.id'), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    payment_method = db.Column(db.String(30), default='cash')  # 'cash', 'online'
    notes = db.Column(db.String(255))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'invoice_id': self.invoice_id,
            'customer_id': self.customer_id,
            'amount': self.amount,
            'payment_method': self.payment_method,
            'notes': self.notes,
            'created_at': self.created_at.isoformat()
        }


class Delivery(db.Model):
    __tablename__ = 'deliveries'
    id = db.Column(db.Integer, primary_key=True)
    invoice_id = db.Column(db.Integer, db.ForeignKey('invoices.id'), nullable=False)
    shop_id = db.Column(db.Integer, db.ForeignKey('shops.id'), nullable=False)
    delivery_person = db.Column(db.String(100))
    status = db.Column(db.String(30), default='pending')  # 'pending', 'packed', 'out_for_delivery', 'delivered', 'cancelled'
    estimated_delivery_time = db.Column(db.String(30))
    notes = db.Column(db.String(255))
    cash_collection_status = db.Column(db.String(30), default='n/a')  # 'pending', 'collected', 'n/a'
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'invoice_id': self.invoice_id,
            'shop_id': self.shop_id,
            'delivery_person': self.delivery_person,
            'status': self.status,
            'estimated_delivery_time': self.estimated_delivery_time,
            'notes': self.notes,
            'cash_collection_status': self.cash_collection_status,
            'created_at': self.created_at.isoformat()
        }


class Expense(db.Model):
    __tablename__ = 'expenses'
    id = db.Column(db.Integer, primary_key=True)
    shop_id = db.Column(db.Integer, db.ForeignKey('shops.id'), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    category = db.Column(db.String(50), nullable=False)  # 'rent', 'electricity', 'salary', 'transport', 'supplier_payment', 'maintenance', 'other'
    description = db.Column(db.String(255))
    date = db.Column(db.String(10), nullable=False)  # YYYY-MM-DD
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'shop_id': self.shop_id,
            'amount': self.amount,
            'category': self.category,
            'description': self.description,
            'date': self.date,
            'created_at': self.created_at.isoformat()
        }


class AiInsight(db.Model):
    __tablename__ = 'ai_insights'
    id = db.Column(db.Integer, primary_key=True)
    shop_id = db.Column(db.Integer, db.ForeignKey('shops.id'), nullable=False)
    content = db.Column(db.Text, nullable=False)
    insight_type = db.Column(db.String(30))  # 'sales', 'stock', 'expenses', 'payments'
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'shop_id': self.shop_id,
            'content': self.content,
            'insight_type': self.insight_type,
            'created_at': self.created_at.isoformat()
        }


class NotificationAlert(db.Model):
    __tablename__ = 'notification_alerts'
    id = db.Column(db.Integer, primary_key=True)
    shop_id = db.Column(db.Integer, db.ForeignKey('shops.id'), nullable=False)
    type = db.Column(db.String(50), nullable=False)  # 'low_stock', 'near_expiry', 'pending_payment', 'unpaid_invoice', 'high_expenses'
    message = db.Column(db.String(255), nullable=False)
    read = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'shop_id': self.shop_id,
            'type': self.type,
            'message': self.message,
            'read': self.read,
            'created_at': self.created_at.isoformat()
        }
    
