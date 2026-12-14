import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, Box, DollarSign, List, Tag, User, Sliders } from 'lucide-react';

const AddEditProduct = () => {
  const { token, API_URL } = useAuth();
  const { id } = useParams();
  const navigate = useNavigate();
  
  const isEditMode = !!id;

  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [sku, setSku] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [quantity, setQuantity] = useState('');
  const [threshold, setThreshold] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isEditMode && token) {
      const fetchProduct = async () => {
        try {
          setFetching(true);
          const res = await fetch(`${API_URL}/products/${id}`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (res.ok) {
            const data = await res.json();
            setName(data.name);
            setCategory(data.category);
            setSku(data.sku || '');
            setCostPrice(data.cost_price.toString());
            setSellingPrice(data.selling_price.toString());
            setQuantity(data.quantity.toString());
            setThreshold(data.low_stock_threshold ? data.low_stock_threshold.toString() : '');
            setSupplierName(data.supplier_name || '');
            setExpiryDate(data.expiry_date || '');
          } else {
            throw new Error('Failed to load product details.');
          }
        } catch (err) {
          setError(err.message);
        } finally {
          setFetching(false);
        }
      };
      fetchProduct();
    }
  }, [id, isEditMode, token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !category || !costPrice || !sellingPrice || !quantity) {
      setError("Please fill in all required fields marked with *");
      return;
    }

    if (parseFloat(costPrice) <= 0 || parseFloat(sellingPrice) <= 0) {
      setError("Prices must be positive numbers.");
      return;
    }

    setLoading(true);
    setError(null);

    const payload = {
      name,
      category,
      sku: sku || null,
      cost_price: parseFloat(costPrice),
      selling_price: parseFloat(sellingPrice),
      quantity: parseInt(quantity),
      low_stock_threshold: threshold ? parseInt(threshold) : null,
      supplier_name: supplierName || null,
      expiry_date: expiryDate || null
    };

    try {
      const url = isEditMode ? `${API_URL}/products/${id}` : `${API_URL}/products`;
      const method = isEditMode ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (res.ok) {
        navigate('/inventory');
      } else {
        throw new Error(data.message || 'Failed to save product details.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="flex h-[70vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary-600 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      
      {/* Back Header */}
      <div className="flex items-center space-x-3">
        <Link to="/inventory" className="p-2 hover:bg-slate-100 rounded-xl text-slate-600 transition-all">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-xl font-black text-slate-800 tracking-tight">{isEditMode ? "Edit Product" : "Add New Product"}</h1>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            {isEditMode ? "Modify details of an existing product" : "Create a new inventory listing"}
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-xs font-semibold text-rose-600">
          {error}
        </div>
      )}

      {/* Form Card */}
      <form onSubmit={handleSubmit} className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm space-y-6">
        
        {/* Core details */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Product Name *</label>
            <div className="relative">
              <Box className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Fortune Mustard Oil 1L"
                className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all font-semibold"
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Category *</label>
            <div className="relative">
              <List className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. Cooking Oils, Dairy, Grains"
                className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all font-semibold"
                required
              />
            </div>
          </div>
        </div>

        {/* Pricing & quantity */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Cost Price (INR) *</label>
            <div className="relative">
              <span className="absolute left-3 top-3 text-sm font-extrabold text-slate-400">₹</span>
              <input
                type="number"
                step="0.01"
                value={costPrice}
                onChange={(e) => setCostPrice(e.target.value)}
                placeholder="145.00"
                className="w-full pl-8 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all font-semibold"
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Selling Price (INR) *</label>
            <div className="relative">
              <span className="absolute left-3 top-3 text-sm font-extrabold text-slate-400">₹</span>
              <input
                type="number"
                step="0.01"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                placeholder="175.00"
                className="w-full pl-8 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all font-semibold"
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Quantity in Stock *</label>
            <div className="relative">
              <Sliders className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="50"
                className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all font-semibold"
                required
              />
            </div>
          </div>

        </div>

        {/* Identifiers & alerts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">SKU / Barcode</label>
            <div className="relative">
              <Tag className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="e.g. OIL0123"
                className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all font-semibold"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Low Stock Warning Threshold</label>
            <div className="relative">
              <Sliders className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="number"
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
                placeholder="Defaults to shop setting (e.g. 10)"
                className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all font-semibold"
              />
            </div>
          </div>
        </div>

        {/* Supplier & dates */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Supplier Name</label>
            <div className="relative">
              <User className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                placeholder="e.g. Adani Wilmar Distribs"
                className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all font-semibold"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Expiry Date (Optional)</label>
            <div className="relative">
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all font-semibold text-slate-700"
              />
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex space-x-3 pt-4 border-t border-slate-100">
          <Link
            to="/inventory"
            className="flex-1 py-3 text-center border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl text-xs font-bold transition-all"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="flex-1 py-3 bg-primary-600 text-white rounded-xl text-xs font-bold hover:bg-primary-700 shadow-md shadow-primary-200 active:scale-95 transition-all flex justify-center items-center"
          >
            {loading ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
            ) : isEditMode ? "Save Product Changes" : "Create Product"}
          </button>
        </div>

      </form>
    </div>
  );
};

export default AddEditProduct;
