import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  ArrowLeft,
  Plus,
  Trash2,
  User,
  ShoppingBag,
  Percent,
  Calculator,
  UserPlus,
  Truck,
  CheckCircle2
} from 'lucide-react';

const CreateInvoice = () => {
  const { token, shop, API_URL } = useAuth();
  const navigate = useNavigate();

  // Master lists
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);

  // Selections
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [items, setItems] = useState([]); // [{product_id, name, quantity, selling_price, max_stock}]
  const [discount, setDiscount] = useState('0');
  const [paidAmount, setPaidAmount] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState('cash');

  // Delivery options
  const [isDelivery, setIsDelivery] = useState(false);
  const [deliveryPerson, setDeliveryPerson] = useState('');
  const [estDeliveryTime, setEstDeliveryTime] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');

  // Quick Customer Create inline
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustAddress, setNewCustAddress] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Load master data
  useEffect(() => {
    const loadData = async () => {
      try {
        const [custRes, prodRes] = await Promise.all([
          fetch(`${API_URL}/customers`, { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch(`${API_URL}/products`, { headers: { 'Authorization': `Bearer ${token}` } })
        ]);
        if (custRes.ok && prodRes.ok) {
          const custData = await custRes.json();
          const prodData = await prodRes.json();
          setCustomers(custData);
          setProducts(prodData);
        }
      } catch (err) {
        console.error("Failed to load setup lists", err);
      }
    };
    if (token) {
      loadData();
    }
  }, [token]);

  const handleAddCustomerSubmit = async (e) => {
    e.preventDefault();
    if (!newCustName) return;

    try {
      const res = await fetch(`${API_URL}/customers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: newCustName,
          phone: newCustPhone,
          address: newCustAddress
        })
      });
      if (res.ok) {
        const newCust = await res.json();
        setCustomers([...customers, newCust]);
        setSelectedCustomerId(newCust.id.toString());
        setShowAddCustomer(false);
        setNewCustName('');
        setNewCustPhone('');
        setNewCustAddress('');
      } else {
        const d = await res.json();
        alert(d.message || "Failed to add customer");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddItem = (productId) => {
    if (!productId) return;
    
    // Check if item already added
    const exists = items.find(it => it.product_id === parseInt(productId));
    if (exists) {
      alert("Product already added. Update its quantity instead.");
      return;
    }

    const prod = products.find(p => p.id === parseInt(productId));
    if (!prod) return;

    if (prod.quantity <= 0) {
      alert("This product is out of stock!");
      return;
    }

    setItems([...items, {
      product_id: prod.id,
      name: prod.name,
      quantity: 1,
      selling_price: prod.selling_price,
      max_stock: prod.quantity
    }]);
  };

  const handleRemoveItem = (index) => {
    setItems(items.filter((_, idx) => idx !== index));
  };

  const handleQtyChange = (index, value) => {
    const qty = parseInt(value) || 1;
    const updated = [...items];
    const max = updated[index].max_stock;
    
    if (qty > max) {
      alert(`Only ${max} units of stock available!`);
      updated[index].quantity = max;
    } else {
      updated[index].quantity = Math.max(1, qty);
    }
    setItems(updated);
  };

  // Calculations
  const subtotal = items.reduce((sum, item) => sum + (item.quantity * item.selling_price), 0);
  
  const taxRate = shop ? shop.tax_percentage : 18.0;
  // Selling price is tax inclusive. GST Included = subtotal - (subtotal / (1 + taxRate/100))
  const gstTax = subtotal - (subtotal / (1 + (taxRate / 100)));
  
  const grandTotal = Math.max(0, subtotal - parseFloat(discount || 0));
  const pendingAmount = Math.max(0, grandTotal - parseFloat(paidAmount || 0));

  const handleSaveInvoice = async () => {
    if (items.length === 0) {
      setError("Please add at least one product item.");
      return;
    }

    setLoading(true);
    setError(null);

    const payload = {
      customer_id: selectedCustomerId ? parseInt(selectedCustomerId) : null,
      items: items.map(it => ({
        product_id: it.product_id,
        quantity: it.quantity
      })),
      discount: parseFloat(discount) || 0,
      paid_amount: parseFloat(paidAmount) || 0,
      payment_method: paymentMethod,
      is_delivery: isDelivery,
      delivery_person: isDelivery ? deliveryPerson : '',
      estimated_delivery_time: isDelivery ? estDeliveryTime : '',
      delivery_notes: isDelivery ? deliveryNotes : ''
    };

    try {
      const res = await fetch(`${API_URL}/invoices`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        navigate(`/invoices/${data.id}`);
      } else {
        throw new Error(data.message || "Failed to save invoice.");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      
      {/* Header */}
      <div className="flex items-center space-x-3">
        <Link to="/invoices" className="p-2 hover:bg-slate-100 rounded-xl text-slate-600 transition-all">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-xl font-black text-slate-800 tracking-tight">Create Invoice</h1>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Create tax bills & record walk-in or regular customer sales</p>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-xs font-semibold text-rose-600">
          {error}
        </div>
      )}

      {/* Main Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Side: Invoice Items & Customer details */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Customer Selection Card */}
          <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-slate-800 text-sm uppercase tracking-wider flex items-center space-x-2">
                <User className="h-4 w-4 text-primary-600" />
                <span>1. Select Customer</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowAddCustomer(!showAddCustomer)}
                className="text-xs font-bold text-primary-600 hover:text-primary-700 flex items-center space-x-1"
              >
                <UserPlus className="h-4 w-4" />
                <span>Quick Add Customer</span>
              </button>
            </div>

            {showAddCustomer ? (
              <form onSubmit={handleAddCustomerSubmit} className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-3">
                <p className="text-xs font-bold text-slate-500">NEW CUSTOMER PROFILE</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Full Name *"
                    value={newCustName}
                    onChange={(e) => setNewCustName(e.target.value)}
                    className="p-2 border border-slate-200 rounded-xl text-xs font-semibold"
                    required
                  />
                  <input
                    type="tel"
                    placeholder="Phone Number"
                    value={newCustPhone}
                    onChange={(e) => setNewCustPhone(e.target.value)}
                    className="p-2 border border-slate-200 rounded-xl text-xs font-semibold"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Address details"
                  value={newCustAddress}
                  onChange={(e) => setNewCustAddress(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-xl text-xs font-semibold"
                />
                <div className="flex space-x-2">
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-primary-600 text-white rounded-lg text-xs font-bold hover:bg-primary-700"
                  >
                    Save & Select
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddCustomer(false)}
                    className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-bold hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div className="relative">
                <select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="w-full p-2.5 border border-slate-200 rounded-xl text-sm bg-white font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="">Walk-in Customer (Guest)</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.phone ? `(${c.phone})` : ''} - Due: ₹{c.pending_amount.toFixed(2)}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Product Items Selector & List */}
          <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm space-y-4">
            <h3 className="font-extrabold text-slate-800 text-sm uppercase tracking-wider flex items-center space-x-2">
              <ShoppingBag className="h-4 w-4 text-primary-600" />
              <span>2. Add Products</span>
            </h3>

            {/* Select Product Dropdown */}
            <div className="relative">
              <select
                onChange={(e) => {
                  handleAddItem(e.target.value);
                  e.target.value = ''; // Reset select
                }}
                className="w-full p-2.5 border border-slate-200 rounded-xl text-sm bg-white font-semibold text-slate-700 focus:outline-none"
              >
                <option value="">Search & select a product to add to invoice...</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id} disabled={p.quantity <= 0}>
                    {p.name} - Price: ₹{p.selling_price.toFixed(2)} ({p.quantity} left) {p.quantity <= 0 ? ' [OUT OF STOCK]' : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Selected Items Table */}
            <div className="border border-slate-100 rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50">
                    <th className="py-3 px-4">Item Name</th>
                    <th className="py-3 px-4">Selling Rate</th>
                    <th className="py-3 px-4 w-28">Quantity</th>
                    <th className="py-3 px-4">Total (₹)</th>
                    <th className="py-3 px-4 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 text-xs font-semibold text-slate-700">
                  {items.length > 0 ? (
                    items.map((item, index) => (
                      <tr key={item.product_id}>
                        <td className="py-3 px-4 font-bold text-slate-800">{item.name}</td>
                        <td className="py-3 px-4">₹{item.selling_price.toFixed(2)}</td>
                        <td className="py-3 px-4">
                          <input
                            type="number"
                            min="1"
                            max={item.max_stock}
                            value={item.quantity}
                            onChange={(e) => handleQtyChange(index, e.target.value)}
                            className="w-20 p-1 border border-slate-200 rounded-lg text-center font-bold text-slate-800"
                          />
                        </td>
                        <td className="py-3 px-4 font-bold">₹{(item.quantity * item.selling_price).toFixed(2)}</td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => handleRemoveItem(index)}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" className="py-8 text-center text-[11px] font-bold text-slate-400">
                        No product items added yet. Choose from the dropdown list above.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Delivery Configuration Option */}
          <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm space-y-4">
            <label className="flex items-center space-x-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isDelivery}
                onChange={(e) => setIsDelivery(e.target.checked)}
                className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-slate-300 rounded"
              />
              <span className="text-sm font-bold text-slate-800 flex items-center space-x-2">
                <Truck className="h-4 w-4 text-slate-400" />
                <span>Create Delivery Order for this Invoice</span>
              </span>
            </label>

            {isDelivery && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-50 animate-fade-in">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Delivery Person Name</label>
                  <input
                    type="text"
                    value={deliveryPerson}
                    onChange={(e) => setDeliveryPerson(e.target.value)}
                    placeholder="e.g. Ramesh Kumar"
                    className="w-full p-2 border border-slate-200 rounded-xl text-xs font-semibold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Estimated Delivery Time / Date</label>
                  <input
                    type="text"
                    value={estDeliveryTime}
                    onChange={(e) => setEstDeliveryTime(e.target.value)}
                    placeholder="e.g. Today by 6:00 PM"
                    className="w-full p-2 border border-slate-200 rounded-xl text-xs font-semibold"
                  />
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Delivery Notes</label>
                  <input
                    type="text"
                    value={deliveryNotes}
                    onChange={(e) => setDeliveryNotes(e.target.value)}
                    placeholder="e.g. Cash On Delivery. Customer has requested contactless delivery."
                    className="w-full p-2 border border-slate-200 rounded-xl text-xs font-semibold"
                  />
                </div>
              </div>
            )}
          </div>

        </div>

        {/* Right Side: Total calculations & checkout logs */}
        <div className="space-y-6">
          
          <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm space-y-6">
            <h3 className="font-extrabold text-slate-800 text-sm uppercase tracking-wider flex items-center space-x-2">
              <Calculator className="h-4 w-4 text-primary-600" />
              <span>3. Bill Summary</span>
            </h3>

            {/* Calculations breakdowns */}
            <div className="space-y-3 text-sm font-semibold text-slate-600 border-b border-slate-100 pb-4">
              <div className="flex justify-between">
                <span>Subtotal (Tax inclusive):</span>
                <span className="text-slate-800">₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-400">
                <span>GST Tax Included ({taxRate}%):</span>
                <span>₹{gstTax.toFixed(2)}</span>
              </div>
              
              {/* Discount Input */}
              <div className="flex justify-between items-center pt-1">
                <span className="flex items-center space-x-1">
                  <Percent className="h-3.5 w-3.5 text-slate-400" />
                  <span>Discount (₹):</span>
                </span>
                <input
                  type="number"
                  min="0"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  className="w-24 p-1 border border-slate-200 rounded-lg text-right font-bold text-slate-800 text-xs"
                />
              </div>

              {/* Paid Amount Input */}
              <div className="flex justify-between items-center pt-1 border-t border-dashed border-slate-100 mt-2">
                <span>Paid Upfront (₹):</span>
                <input
                  type="number"
                  min="0"
                  max={grandTotal}
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value)}
                  className="w-24 p-1 border border-slate-200 rounded-lg text-right font-bold text-emerald-600 text-xs animate-pulse-once"
                />
              </div>

              {/* Payment Method */}
              <div className="flex justify-between items-center pt-1">
                <span>Payment Mode:</span>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="p-1 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 bg-white cursor-pointer"
                >
                  <option value="cash">Cash</option>
                  <option value="online">Online (UPI/GPay)</option>
                  <option value="mix">Mixed Payment</option>
                </select>
              </div>

            </div>

            {/* Totals displays */}
            <div className="space-y-2">
              <div className="flex justify-between text-base font-black text-slate-800">
                <span>Grand Total:</span>
                <span className="text-lg text-primary-700">₹{grandTotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold">
                <span>Pending Balance:</span>
                <span className={pendingAmount > 0 ? 'text-rose-600' : 'text-slate-500'}>
                  ₹{pendingAmount.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Checkout Action Button */}
            <button
              onClick={handleSaveInvoice}
              disabled={loading}
              className="w-full py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-bold shadow-md shadow-primary-200 active:scale-95 transition-all flex items-center justify-center space-x-2"
            >
              {loading ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Generate Invoice</span>
                </>
              )}
            </button>

          </div>

        </div>

      </div>

    </div>
  );
};

export default CreateInvoice;
