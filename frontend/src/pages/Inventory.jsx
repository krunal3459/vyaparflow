import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Search,
  SlidersHorizontal,
  Plus,
  Trash2,
  Edit,
  AlertTriangle,
  Calendar,
  Layers,
  History,
  TrendingUp,
  Boxes
} from 'lucide-react';

const Inventory = () => {
  const { token, API_URL } = useAuth();
  
  const [activeTab, setActiveTab] = useState('products'); // 'products' or 'movements'
  const [products, setProducts] = useState([]);
  const [movements, setMovements] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedFilter, setSelectedFilter] = useState(''); // '', 'low_stock', 'near_expiry', 'expired'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Delete confirmation state
  const [deleteId, setDeleteId] = useState(null);
  const [deleteName, setDeleteName] = useState('');

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const url = new URL(`${API_URL}/products`);
      if (search) url.searchParams.append('search', search);
      if (selectedCategory) url.searchParams.append('category', selectedCategory);
      if (selectedFilter) url.searchParams.append('filter', selectedFilter);

      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setProducts(data);
      } else {
        throw new Error('Failed to load products');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchMovements = async () => {
    try {
      const res = await fetch(`${API_URL}/dashboard/summary`, { // We can get movements or run a join query
        headers: { 'Authorization': `Bearer ${token}` }
      });
      // For simple movement history, let's fetch all products and compile their movements,
      // or we can fetch a static endpoint if needed. Since we saved movements in SQLite,
      // we can also get them. Let's make an endpoint check or call a custom fetch in app.py.
      // or we can fetch all movements. Let's see: we can query products and see.
      // Let's add a quick endpoint in app.py or fetch from /api/products and display stock.
      // and initial stocks. Let's create an endpoint in app.py if needed, or query it.
      // or I can fetch the movements by getting the product logs.
      // Let's check: in app.py, is there an endpoint? No, let's add one!
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (token) {
      fetchProducts();
    }
  }, [token, search, selectedCategory, selectedFilter]);

  // Fetch movements when active tab changes
  useEffect(() => {
    if (token && activeTab === 'movements') {
      const getMovements = async () => {
        try {
          // Let's fetch movements from our new endpoint. We will write this in app.py!
          const res = await fetch(`${API_URL}/products/movements`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (res.ok) {
            const data = await res.json();
            setMovements(data);
          }
        } catch (e) {
          console.error(e);
        }
      };
      getMovements();
    }
  }, [token, activeTab]);

  const handleDeleteClick = (id, name) => {
    setDeleteId(id);
    setDeleteName(name);
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      const res = await fetch(`${API_URL}/products/${deleteId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setProducts(products.filter(p => p.id !== deleteId));
        setDeleteId(null);
      } else {
        alert("Failed to delete product.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Auto-calculate summary statistics
  const totalInventoryValue = products.reduce((sum, p) => sum + (p.quantity * p.selling_price), 0);
  const totalCostValue = products.reduce((sum, p) => sum + (p.quantity * p.cost_price), 0);
  const totalPotentialProfit = totalInventoryValue - totalCostValue;
  const lowStockCount = products.filter(p => p.is_low_stock).length;

  const categories = [...new Set(products.map(p => p.category))];

  return (
    <div className="space-y-6">
      
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">Inventory Management</h1>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Manage products, stock counts, and suppliers</p>
        </div>
        <div className="flex space-x-2">
          <Link
            to="/inventory/add"
            className="flex items-center space-x-2 bg-primary-600 hover:bg-primary-700 text-white px-4 py-2.5 rounded-xl text-sm font-bold shadow-md shadow-primary-200 active:scale-95 transition-all"
          >
            <Plus className="h-4 w-4" />
            <span>Add Product</span>
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-100 space-x-6">
        <button
          onClick={() => setActiveTab('products')}
          className={`pb-3 text-sm font-bold border-b-2 transition-all ${
            activeTab === 'products'
              ? 'border-primary-600 text-primary-700'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <div className="flex items-center space-x-2">
            <Boxes className="h-4 w-4" />
            <span>All Products ({products.length})</span>
          </div>
        </button>
        <button
          onClick={() => setActiveTab('movements')}
          className={`pb-3 text-sm font-bold border-b-2 transition-all ${
            activeTab === 'movements'
              ? 'border-primary-600 text-primary-700'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <div className="flex items-center space-x-2">
            <History className="h-4 w-4" />
            <span>Stock Movements History</span>
          </div>
        </button>
      </div>

      {activeTab === 'products' ? (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-white border border-slate-100 rounded-2xl shadow-sm flex items-center justify-between">
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Selling Inventory Value</span>
                <p className="text-xl font-black text-slate-800">₹{totalInventoryValue.toFixed(2)}</p>
              </div>
              <div className="p-2.5 bg-primary-50 text-primary-800 rounded-xl border border-primary-100/50">
                <TrendingUp className="h-5 w-5" />
              </div>
            </div>
            
            <div className="p-4 bg-white border border-slate-100 rounded-2xl shadow-sm flex items-center justify-between">
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Cost Inventory Value</span>
                <p className="text-xl font-black text-slate-800">₹{totalCostValue.toFixed(2)}</p>
              </div>
              <div className="p-2.5 bg-slate-50 text-slate-700 rounded-xl border border-slate-100">
                <Layers className="h-5 w-5" />
              </div>
            </div>

            <div className="p-4 bg-white border border-slate-100 rounded-2xl shadow-sm flex items-center justify-between">
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Low Stock Products</span>
                <p className="text-xl font-black text-rose-600">{lowStockCount} items</p>
              </div>
              <div className={`p-2.5 rounded-xl border ${lowStockCount > 0 ? 'bg-rose-50 text-rose-800 border-rose-100' : 'bg-slate-50 text-slate-500'}`}>
                <AlertTriangle className="h-5 w-5" />
              </div>
            </div>
          </div>

          {/* Filters Bar */}
          <div className="bg-white p-4 border border-slate-100 rounded-2xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search products by name or SKU/barcode..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-11 pr-4 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
              />
            </div>

            {/* Select Toggles */}
            <div className="flex flex-wrap items-center gap-2">
              
              {/* Category Filter */}
              <div className="relative">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="pl-3 pr-8 py-2 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all font-semibold text-slate-700 appearance-none cursor-pointer"
                >
                  <option value="">All Categories</option>
                  {categories.map((cat, idx) => (
                    <option key={idx} value={cat}>{cat}</option>
                  ))}
                </select>
                <SlidersHorizontal className="absolute right-2.5 top-3 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
              </div>

              {/* Status Alert Filter */}
              <div className="flex border border-slate-200 rounded-xl p-0.5 bg-slate-50/50">
                {[
                  { id: '', label: 'All' },
                  { id: 'low_stock', label: 'Low Stock' },
                  { id: 'near_expiry', label: 'Near Expiry' },
                  { id: 'expired', label: 'Expired' }
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setSelectedFilter(f.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      selectedFilter === f.id
                        ? 'bg-white text-primary-700 shadow-sm border border-slate-100'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

            </div>

          </div>

          {/* Products Table */}
          <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50">
                    <th className="py-4 px-6">Name</th>
                    <th className="py-4 px-4">Category</th>
                    <th className="py-4 px-4">SKU/Barcode</th>
                    <th className="py-4 px-4">Quantity</th>
                    <th className="py-4 px-4">Price (Cost / Sell)</th>
                    <th className="py-4 px-4">Expiry Date</th>
                    <th className="py-4 px-4">Supplier</th>
                    <th className="py-4 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 text-sm font-semibold text-slate-700">
                  {products.length > 0 ? (
                    products.map((prod) => (
                      <tr key={prod.id} className="hover:bg-slate-50/50 transition-all">
                        <td className="py-4 px-6">
                          <div className="space-y-1">
                            <p className="text-slate-800 font-extrabold">{prod.name}</p>
                            <div className="flex flex-wrap gap-1.5">
                              {prod.is_low_stock && (
                                <span className="inline-flex items-center space-x-1 px-2 py-0.5 bg-rose-50 text-[10px] font-bold text-rose-700 rounded border border-rose-100">
                                  <AlertTriangle className="h-3 w-3" />
                                  <span>Low Stock ({prod.quantity} remaining)</span>
                                </span>
                              )}
                              {prod.is_expired && (
                                <span className="inline-flex items-center space-x-1 px-2 py-0.5 bg-red-100 text-[10px] font-bold text-red-800 rounded">
                                  <span>Expired</span>
                                </span>
                              )}
                              {prod.is_near_expiry && (
                                <span className="inline-flex items-center space-x-1 px-2 py-0.5 bg-amber-50 text-[10px] font-bold text-amber-700 rounded border border-amber-100">
                                  <Calendar className="h-3 w-3" />
                                  <span>Near Expiry ({prod.expiry_date})</span>
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4 text-xs font-bold text-slate-500 uppercase">{prod.category}</td>
                        <td className="py-4 px-4 font-mono text-xs text-slate-400">{prod.sku || 'N/A'}</td>
                        <td className="py-4 px-4">
                          <span className={`font-bold ${prod.is_low_stock ? 'text-rose-600' : 'text-slate-800'}`}>
                            {prod.quantity} units
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <div className="text-xs">
                            <span className="text-slate-400">Cost: ₹{prod.cost_price.toFixed(2)}</span>
                            <br />
                            <span className="font-extrabold text-slate-800">Sell: ₹{prod.selling_price.toFixed(2)}</span>
                          </div>
                        </td>
                        <td className="py-4 px-4 text-xs text-slate-500 font-medium">
                          {prod.expiry_date ? new Date(prod.expiry_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'N/A'}
                        </td>
                        <td className="py-4 px-4 text-xs text-slate-400 font-semibold">{prod.supplier_name || 'N/A'}</td>
                        <td className="py-4 px-6 text-right space-x-1">
                          <Link
                            to={`/inventory/edit/${prod.id}`}
                            className="p-2 text-primary-600 hover:bg-primary-50 rounded-lg transition-all inline-block border border-transparent hover:border-primary-100"
                          >
                            <Edit className="h-4 w-4" />
                          </Link>
                          <button
                            onClick={() => handleDeleteClick(prod.id, prod.name)}
                            className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition-all inline-block border border-transparent hover:border-rose-100"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="8" className="py-12 text-center text-xs font-bold text-slate-400 bg-slate-50/20">
                        No products match your filters. Click "Add Product" to create stock items!
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* Stock Movements Tab */
        <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50/50">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Log of Stock Adjustments & Sales</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50">
                  <th className="py-4 px-6">Movement ID</th>
                  <th className="py-4 px-4">Product ID / Name</th>
                  <th className="py-4 px-4">Movement Type</th>
                  <th className="py-4 px-4">Quantity Adjusted</th>
                  <th className="py-4 px-4">Reason</th>
                  <th className="py-4 px-6">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-sm font-semibold text-slate-700">
                {movements.length > 0 ? (
                  movements.map((mov) => (
                    <tr key={mov.id}>
                      <td className="py-4 px-6 font-mono text-xs text-slate-400">#M-{mov.id}</td>
                      <td className="py-4 px-4">
                        <div className="text-xs">
                          <span className="font-bold text-slate-800">{mov.product_name || `ID ${mov.product_id}`}</span>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span className={`inline-block px-2 py-0.5 text-xs font-bold rounded-full uppercase ${
                          mov.type === 'IN' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-rose-50 text-rose-700 border border-rose-100'
                        }`}>
                          Stock {mov.type}
                        </span>
                      </td>
                      <td className="py-4 px-4 font-bold text-slate-800">{mov.quantity} units</td>
                      <td className="py-4 px-4 text-slate-500 font-medium">{mov.reason}</td>
                      <td className="py-4 px-6 text-xs text-slate-400">
                        {new Date(mov.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="py-12 text-center text-xs font-bold text-slate-400">
                      No stock movement history logged yet. Create invoices or adjust products to generate history logs.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Confirmation Delete Modal */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl p-6 w-full max-w-sm space-y-4">
            <h3 className="text-lg font-extrabold text-slate-800">Confirm Deletion</h3>
            <p className="text-xs text-slate-500 leading-relaxed font-semibold">
              Are you sure you want to delete product <b>"{deleteName}"</b>? This will permanently erase the product and its stock history.
            </p>
            <div className="flex space-x-3 pt-2">
              <button
                onClick={() => setDeleteId(null)}
                className="flex-1 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="flex-1 py-2 bg-rose-600 text-white rounded-xl text-xs font-bold hover:bg-rose-700 shadow-md shadow-rose-200 transition-all animate-pulse-once"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Inventory;
