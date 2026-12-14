import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Store, MapPin, Phone, Hash, Percent, Sliders, Check } from 'lucide-react';

const Settings = () => {
  const { shop, saveShopSettings } = useAuth();

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [prefix, setPrefix] = useState('INV');
  const [tax, setTax] = useState('18.0');
  const [threshold, setThreshold] = useState('10');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (shop) {
      setName(shop.name || '');
      setAddress(shop.address || '');
      setPhone(shop.phone || '');
      setGstNumber(shop.gst_number || '');
      setPrefix(shop.invoice_prefix || 'INV');
      setTax(shop.tax_percentage ? shop.tax_percentage.toString() : '18.0');
      setThreshold(shop.low_stock_threshold ? shop.low_stock_threshold.toString() : '10');
    }
  }, [shop]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !address || !phone) {
      setError("Shop name, address, and phone number are required!");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(false);

    const successVal = await saveShopSettings({
      name,
      address,
      phone,
      gst_number: gstNumber || null,
      invoice_prefix: prefix || 'INV',
      tax_percentage: parseFloat(tax) || 18.0,
      low_stock_threshold: parseInt(threshold) || 10,
      currency: 'INR'
    });
    
    setLoading(false);
    if (successVal) {
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } else {
      setError("Failed to update settings. Please check credentials or permissions.");
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      
      {/* Title Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-800 tracking-tight">Shop Settings</h1>
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Configure store details, tax rules, and invoice configurations</p>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-xs font-semibold text-rose-600">
          {error}
        </div>
      )}

      {success && (
        <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-xs font-semibold text-emerald-700 flex items-center space-x-2">
          <Check className="h-4 w-4" />
          <span>Shop settings updated successfully!</span>
        </div>
      )}

      {/* Main settings form */}
      <form onSubmit={handleSubmit} className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm space-y-6">
        
        <div className="flex items-center space-x-3 pb-4 border-b border-slate-100">
          <div className="p-2 bg-primary-50 text-primary-700 rounded-xl">
            <Store className="h-5 w-5" />
          </div>
          <h3 className="font-extrabold text-slate-800 text-sm uppercase tracking-wider">Business Profile Info</h3>
        </div>

        {/* Name and Phone */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Shop Name *</label>
            <div className="relative">
              <Store className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Bharat Grocery Store"
                className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold"
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Store Phone *</label>
            <div className="relative">
              <Phone className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 9876543210"
                className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold"
                required
              />
            </div>
          </div>
        </div>

        {/* Address */}
        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Shop Address *</label>
          <div className="relative">
            <MapPin className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <textarea
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Full shop address..."
              rows="3"
              className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-sm font-semibold"
              required
            />
          </div>
        </div>

        {/* Identifiers */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">GSTIN Number (Optional)</label>
            <div className="relative">
              <Hash className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={gstNumber}
                onChange={(e) => setGstNumber(e.target.value)}
                placeholder="e.g. 27AAAAA1111A1Z1"
                className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Invoice numbering Prefix</label>
            <div className="relative">
              <Hash className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={prefix}
                onChange={(e) => setPrefix(e.target.value)}
                placeholder="e.g. BGS"
                className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold"
              />
            </div>
          </div>
        </div>

        {/* Rules */}
        <div className="flex items-center space-x-3 pb-2 pt-4 border-b border-slate-100">
          <div className="p-2 bg-primary-50 text-primary-700 rounded-xl">
            <Sliders className="h-5 w-5" />
          </div>
          <h3 className="font-extrabold text-slate-800 text-sm uppercase tracking-wider">Financial & Stock Rules</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Default GST Tax Percentage (%)</label>
            <div className="relative">
              <Percent className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="number"
                step="0.1"
                value={tax}
                onChange={(e) => setTax(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Default Low Stock threshold warning</label>
            <div className="relative">
              <Sliders className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="number"
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold"
              />
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="pt-4 border-t border-slate-100">
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-bold shadow-md shadow-primary-200 active:scale-95 transition-all flex justify-center items-center"
          >
            {loading ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
            ) : "Save Settings Changes"}
          </button>
        </div>

      </form>

    </div>
  );
};

export default Settings;
