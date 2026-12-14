import sys
import os
from datetime import datetime, timedelta

# Add backend directory to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app import app
from models import (
    db, User, Shop, Product, StockMovement, Customer, 
    Invoice, InvoiceItem, Payment, Delivery, Expense, 
    AiInsight, NotificationAlert
)

def seed_database():
    print("Initializing Database Seeder...")
    db.drop_all()
    db.create_all()
    print("Tables created.")

    # 1. Create Users
    admin_user = User(username="admin", role="admin")
    admin_user.set_password("admin123")
    
    staff_user = User(username="staff", role="staff")
    staff_user.set_password("staff123")
    
    db.session.add(admin_user)
    db.session.add(staff_user)
    db.session.commit()
    print(f"Users created: {admin_user.username} (admin), {staff_user.username} (staff)")

    # 2. Create Shop
    shop = Shop(
        owner_id=admin_user.id,
        name="Bharat Grocery Store",
        address="Shop No 4, Sector 15, Vashi, Navi Mumbai, Maharashtra 400703",
        phone="9876543210",
        gst_number="27AAAAA1111A1Z1",
        invoice_prefix="BGS",
        currency="INR",
        tax_percentage=18.0,
        low_stock_threshold=15
    )
    db.session.add(shop)
    db.session.commit()
    print(f"Shop created: {shop.name}")

    # 3. Create Customers
    customers = [
        Customer(
            shop_id=shop.id,
            name="Rajesh Kumar",
            phone="9820012345",
            address="A-101, Shanti Apartments, Vashi",
            total_purchases=15450.0,
            pending_amount=1200.0,
            last_purchase_date=(datetime.utcnow() - timedelta(days=2)).strftime("%Y-%m-%d"),
            category="regular"
        ),
        Customer(
            shop_id=shop.id,
            name="Sunita Sharma",
            phone="9819988776",
            address="Flat 402, Shiv Shakti Tower, Koper Khairane",
            total_purchases=28400.0,
            pending_amount=0.0,
            last_purchase_date=(datetime.utcnow() - timedelta(days=1)).strftime("%Y-%m-%d"),
            category="high_value"
        ),
        Customer(
            shop_id=shop.id,
            name="Amit Patel",
            phone="9892233445",
            address="B-304, Green View CHS, Sanpada",
            total_purchases=4500.0,
            pending_amount=2450.0,
            last_purchase_date=(datetime.utcnow() - timedelta(days=5)).strftime("%Y-%m-%d"),
            category="pending_payment"
        ),
        Customer(
            shop_id=shop.id,
            name="Priya Singh",
            phone="9769012345",
            address="C-12, Sector 9, Vashi",
            total_purchases=1200.0,
            pending_amount=450.0,
            last_purchase_date=(datetime.utcnow() - timedelta(days=12)).strftime("%Y-%m-%d"),
            category="inactive"
        )
    ]
    for cust in customers:
        db.session.add(cust)
    db.session.commit()
    print("Customers seeded.")

    # 4. Create Products
    products = [
        Product(
            shop_id=shop.id,
            name="Ashirvaad Shudh Chakki Atta 10kg",
            category="Grains & Flours",
            sku="ATTA01",
            cost_price=380.0,
            selling_price=440.0,
            quantity=45,
            low_stock_threshold=15,
            supplier_name="ITC Distributors Ltd.",
            expiry_date=(datetime.utcnow() + timedelta(days=90)).strftime("%Y-%m-%d")
        ),
        Product(
            shop_id=shop.id,
            name="Basmati Rice Premium 5kg",
            category="Grains & Flours",
            sku="RICE01",
            cost_price=450.0,
            selling_price=550.0,
            quantity=8,  # Low Stock!
            low_stock_threshold=12,
            supplier_name="India Gate Rice Corp",
            expiry_date=(datetime.utcnow() + timedelta(days=180)).strftime("%Y-%m-%d")
        ),
        Product(
            shop_id=shop.id,
            name="Tata Tea Premium 1kg",
            category="Beverages",
            sku="TEA01",
            cost_price=280.0,
            selling_price=320.0,
            quantity=25,
            low_stock_threshold=10,
            supplier_name="Tata Consumer Products",
            expiry_date=(datetime.utcnow() + timedelta(days=120)).strftime("%Y-%m-%d")
        ),
        Product(
            shop_id=shop.id,
            name="Parle-G Gold Biscuits 100g",
            category="Snacks",
            sku="BIS01",
            cost_price=8.0,
            selling_price=10.0,
            quantity=120,
            low_stock_threshold=30,
            supplier_name="Parle Products Pvt Ltd",
            expiry_date=(datetime.utcnow() + timedelta(days=45)).strftime("%Y-%m-%d")
        ),
        Product(
            shop_id=shop.id,
            name="Amul Butter 500g",
            category="Dairy",
            sku="DAI01",
            cost_price=225.0,
            selling_price=250.0,
            quantity=4,  # Low Stock!
            low_stock_threshold=10,
            supplier_name="Amul GCMMF Ltd.",
            expiry_date=(datetime.utcnow() + timedelta(days=15)).strftime("%Y-%m-%d") # Near Expiry!
        ),
        Product(
            shop_id=shop.id,
            name="Maggi 2-Min Noodles 70g",
            category="Snacks",
            sku="MAGG01",
            cost_price=11.5,
            selling_price=14.0,
            quantity=150,
            low_stock_threshold=40,
            supplier_name="Nestle India",
            expiry_date=(datetime.utcnow() + timedelta(days=150)).strftime("%Y-%m-%d")
        ),
        Product(
            shop_id=shop.id,
            name="Dettol Liquid Handwash 200ml",
            category="Personal Care",
            sku="SOAP01",
            cost_price=80.0,
            selling_price=99.0,
            quantity=12,  # Low Stock!
            low_stock_threshold=15,
            supplier_name="Reckitt Benckiser",
            expiry_date=(datetime.utcnow() + timedelta(days=365)).strftime("%Y-%m-%d")
        ),
        Product(
            shop_id=shop.id,
            name="Fortune Mustard Oil 1L",
            category="Cooking Oils",
            sku="OIL01",
            cost_price=145.0,
            selling_price=175.0,
            quantity=35,
            low_stock_threshold=12,
            supplier_name="Adani Wilmar",
            expiry_date=(datetime.utcnow() + timedelta(days=240)).strftime("%Y-%m-%d")
        ),
        Product(
            shop_id=shop.id,
            name="Coca Cola 1.25L",
            category="Beverages",
            sku="COLA01",
            cost_price=60.0,
            selling_price=70.0,
            quantity=60,
            low_stock_threshold=20,
            supplier_name="Hindustan Coca-Cola",
            expiry_date=(datetime.utcnow() + timedelta(days=5)).strftime("%Y-%m-%d")  # Near Expiry!
        )
    ]
    
    for prod in products:
        db.session.add(prod)
    db.session.commit()
    print("Products seeded.")

    # 5. Stock Movements
    for prod in products:
        mov = StockMovement(
            product_id=prod.id,
            type="IN",
            quantity=prod.quantity,
            reason="Initial Stocking"
        )
        db.session.add(mov)
    db.session.commit()
    print("Stock movements recorded.")

    # 6. Expenses (Rent, Electricity, Salary)
    expenses = [
        Expense(
            shop_id=shop.id,
            amount=12000.0,
            category="rent",
            description="Shop rent for June 2026",
            date=(datetime.utcnow() - timedelta(days=15)).strftime("%Y-%m-%d")
        ),
        Expense(
            shop_id=shop.id,
            amount=3200.0,
            category="electricity",
            description="MSEB Power bill for May-June",
            date=(datetime.utcnow() - timedelta(days=10)).strftime("%Y-%m-%d")
        ),
        Expense(
            shop_id=shop.id,
            amount=8000.0,
            category="salary",
            description="Salary for shop helper Ramesh",
            date=(datetime.utcnow() - timedelta(days=5)).strftime("%Y-%m-%d")
        ),
        Expense(
            shop_id=shop.id,
            amount=1500.0,
            category="transport",
            description="Auto fare for fetching goods from APMC market",
            date=(datetime.utcnow() - timedelta(days=2)).strftime("%Y-%m-%d")
        ),
        Expense(
            shop_id=shop.id,
            amount=420.0,
            category="maintenance",
            description="Repaired display rack light",
            date=(datetime.utcnow() - timedelta(days=1)).strftime("%Y-%m-%d")
        )
    ]
    for exp in expenses:
        db.session.add(exp)
    db.session.commit()
    print("Expenses seeded.")

    # 7. Invoices, InvoiceItems, Payments and Deliveries
    # Invoice 1: Rajesh Kumar - Partially Paid - Cash
    # Items: 2x Atta, 1x Oil
    inv1 = Invoice(
        shop_id=shop.id,
        customer_id=customers[0].id,
        invoice_number="BGS-2026-0001",
        subtotal=1055.0,
        discount=55.0,
        tax_amount=180.0,
        grand_total=1180.0,
        profit=145.0,
        paid_amount=680.0,
        pending_amount=500.0,
        status="partially_paid",
        payment_method="cash",
        created_at=datetime.utcnow() - timedelta(days=4)
    )
    db.session.add(inv1)
    db.session.commit()

    inv1_item1 = InvoiceItem(
        invoice_id=inv1.id,
        product_id=products[0].id,
        product_name=products[0].name,
        quantity=2,
        cost_price=380.0,
        selling_price=440.0,
        tax_amount=158.4,
        total_price=880.0
    )
    inv1_item2 = InvoiceItem(
        invoice_id=inv1.id,
        product_id=products[7].id,
        product_name=products[7].name,
        quantity=1,
        cost_price=145.0,
        selling_price=175.0,
        tax_amount=31.5,
        total_price=175.0
    )
    db.session.add(inv1_item1)
    db.session.add(inv1_item2)
    
    pay1 = Payment(
        invoice_id=inv1.id,
        customer_id=customers[0].id,
        amount=680.0,
        payment_method="cash",
        notes="First payment on purchase",
        created_at=datetime.utcnow() - timedelta(days=4)
    )
    db.session.add(pay1)
    db.session.commit()

    # Invoice 2: Sunita Sharma - Fully Paid - Online (GPay)
    # Items: 1x Basmati, 2x Amul Butter, 10x Parle-G, 1x Tea
    inv2 = Invoice(
        shop_id=shop.id,
        customer_id=customers[1].id,
        invoice_number="BGS-2026-0002",
        subtotal=1470.0,
        discount=70.0,
        tax_amount=252.0,
        grand_total=1652.0,
        profit=235.0,
        paid_amount=1652.0,
        pending_amount=0.0,
        status="paid",
        payment_method="online",
        created_at=datetime.utcnow() - timedelta(days=2)
    )
    db.session.add(inv2)
    db.session.commit()

    inv2_item1 = InvoiceItem(invoice_id=inv2.id, product_id=products[1].id, product_name=products[1].name, quantity=1, cost_price=450.0, selling_price=550.0, tax_amount=99.0, total_price=550.0)
    inv2_item2 = InvoiceItem(invoice_id=inv2.id, product_id=products[4].id, product_name=products[4].name, quantity=2, cost_price=225.0, selling_price=250.0, tax_amount=90.0, total_price=500.0)
    inv2_item3 = InvoiceItem(invoice_id=inv2.id, product_id=products[3].id, product_name=products[3].name, quantity=10, cost_price=8.0, selling_price=10.0, tax_amount=18.0, total_price=100.0)
    inv2_item4 = InvoiceItem(invoice_id=inv2.id, product_id=products[2].id, product_name=products[2].name, quantity=1, cost_price=280.0, selling_price=320.0, tax_amount=57.6, total_price=320.0)
    
    db.session.add(inv2_item1)
    db.session.add(inv2_item2)
    db.session.add(inv2_item3)
    db.session.add(inv2_item4)

    pay2 = Payment(
        invoice_id=inv2.id,
        customer_id=customers[1].id,
        amount=1652.0,
        payment_method="online",
        notes="UPI Transaction ID 618290382910",
        created_at=datetime.utcnow() - timedelta(days=2)
    )
    db.session.add(pay2)
    db.session.commit()

    # Delivery for Sunita's invoice (delivered)
    delv2 = Delivery(
        invoice_id=inv2.id,
        shop_id=shop.id,
        delivery_person="Vijay (Staff Helper)",
        status="delivered",
        estimated_delivery_time=(datetime.utcnow() - timedelta(days=2)).strftime("%Y-%m-%d %H:%M"),
        notes="Handed over to watchman as requested",
        cash_collection_status="n/a",
        created_at=datetime.utcnow() - timedelta(days=2)
    )
    db.session.add(delv2)
    db.session.commit()

    # Invoice 3: Amit Patel - Unpaid - Delivery pending
    # Items: 5x Atta
    inv3 = Invoice(
        shop_id=shop.id,
        customer_id=customers[2].id,
        invoice_number="BGS-2026-0003",
        subtotal=2200.0,
        discount=100.0,
        tax_amount=378.0,
        grand_total=2478.0,
        profit=300.0,
        paid_amount=0.0,
        pending_amount=2478.0,
        status="unpaid",
        payment_method="cash",
        created_at=datetime.utcnow() - timedelta(hours=6)
    )
    db.session.add(inv3)
    db.session.commit()

    inv3_item = InvoiceItem(
        invoice_id=inv3.id,
        product_id=products[0].id,
        product_name=products[0].name,
        quantity=5,
        cost_price=380.0,
        selling_price=440.0,
        tax_amount=396.0,
        total_price=2200.0
    )
    db.session.add(inv3_item)
    db.session.commit()

    # Active delivery for Amit's invoice
    delv3 = Delivery(
        invoice_id=inv3.id,
        shop_id=shop.id,
        delivery_person="Ramesh Kumar (Delivery Executive)",
        status="out_for_delivery",
        estimated_delivery_time=(datetime.utcnow() + timedelta(hours=2)).strftime("%Y-%m-%d %H:%M"),
        notes="Call customer before reaching building",
        cash_collection_status="pending",
        created_at=datetime.utcnow() - timedelta(hours=6)
    )
    db.session.add(delv3)
    db.session.commit()

    print("Invoices, Items, Payments and Deliveries seeded.")

    # 8. Notification Alerts
    alerts = [
        NotificationAlert(
            shop_id=shop.id,
            type="low_stock",
            message="Amul Butter 500g is below the threshold! (4 packs remaining, threshold 10)"
        ),
        NotificationAlert(
            shop_id=shop.id,
            type="near_expiry",
            message="Amul Butter 500g (4 packs) is expiring on " + products[4].expiry_date
        ),
        NotificationAlert(
            shop_id=shop.id,
            type="low_stock",
            message="Basmati Rice Premium 5kg is below the threshold! (8 packs remaining, threshold 12)"
        ),
        NotificationAlert(
            shop_id=shop.id,
            type="pending_payment",
            message="Customer Amit Patel has a high pending amount of ₹2478.0 from Invoice #BGS-2026-0003"
        )
    ]
    for alert in alerts:
        db.session.add(alert)
    db.session.commit()
    print("Alerts seeded.")

    # 9. AI Insights
    insights = [
        AiInsight(
            shop_id=shop.id,
            insight_type="stock",
            content="Your dairy products (Amul Butter) are running extremely low (4 units left) and have near-expiry dates (expiring in 15 days). We suggest restocking immediately with a smaller batch of 15 units."
        ),
        AiInsight(
            shop_id=shop.id,
            insight_type="payments",
            content="Outstanding customer payments have crossed ₹4,000. Send draft WhatsApp reminders to Rajesh Kumar (₹500 due) and Amit Patel (₹2,478 due) to improve daily cash flow."
        ),
        AiInsight(
            shop_id=shop.id,
            insight_type="sales",
            content="Basmati Rice Premium 5kg is your highest profit margins item (₹100 profit per pack). You only have 8 packs in stock, and the category 'Grains & Flours' contributed 40% of this week's sales. Consider buying more rice to meet weekend demand."
        )
    ]
    for ins in insights:
        db.session.add(ins)
    db.session.commit()
    print("AI Insights seeded.")
    print("Seeding completed successfully!")

if __name__ == "__main__":
    with app.app_context():
        seed_database()
