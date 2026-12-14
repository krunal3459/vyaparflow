import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  MessageSquare,
  ClipboardCopy,
  ExternalLink,
  Users,
  Tag,
  Clock,
  Sparkles,
  ShoppingBag
} from 'lucide-react';

const WhatsAppDrafts = () => {
  const { token, API_URL } = useAuth();

  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [invoices, setInvoices] = useState([]);
  
  // Selection states
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedInvoiceId, setSelectedInvoiceId] = useState('');
  const [templateType, setTemplateType] = useState('reminder'); // 'reminder', 'thank_you', 'delivery', 'offer', 'festival', 'reactivate', 'supplier'
  
  // Custom inputs
  const [customOffer, setCustomOffer] = useState('flat 10% off on all groceries!');
  const [supplierQty, setSupplierQty] = useState('50');

  // Outputs
  const [draftText, setDraftText] = useState('');
  const [waLink, setWaLink] = useState('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadSetupData = async () => {
      try {
        const [custRes, prodRes, invRes] = await Promise.all([
          fetch(`${API_URL}/customers`, { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch(`${API_URL}/products`, { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch(`${API_URL}/invoices`, { headers: { 'Authorization': `Bearer ${token}` } })
        ]);
        if (custRes.ok && prodRes.ok && invRes.ok) {
          setCustomers(await custRes.json());
          setProducts(await prodRes.json());
          setInvoices(await invRes.json());
        }
      } catch (err) {
        console.error("Failed to load drafts selections", err);
      }
    };
    if (token) {
      loadSetupData();
    }
  }, [token]);

  // Handle template generations
  const generateDraft = async () => {
    setLoading(true);
    setDraftText('');
    setWaLink('');
    try {
      if (templateType === 'reminder') {
        if (!selectedInvoiceId) {
          alert("Please select a pending invoice!");
          setLoading(false);
          return;
        }
        const res = await fetch(`${API_URL}/whatsapp/payment-reminder`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ invoice_id: parseInt(selectedInvoiceId) })
        });
        if (res.ok) {
          const d = await res.json();
          setDraftText(d.message_draft);
          setWaLink(d.link);
        }
      } else if (templateType === 'delivery') {
        // Find if a delivery exists for this invoice or generate one
        const activeInvoice = invoices.find(inv => inv.id === parseInt(selectedInvoiceId));
        if (!activeInvoice) {
          alert("Please select an invoice with a delivery order!");
          setLoading(false);
          return;
        }
        
        // Fetch delivery or create a mock draft
        const detailRes = await fetch(`${API_URL}/invoices/${selectedInvoiceId}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (detailRes.ok) {
          const detail = await detailRes.json();
          if (detail.delivery) {
            const res = await fetch(`${API_URL}/whatsapp/delivery-update`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
              body: JSON.stringify({ delivery_id: detail.delivery.id })
            });
            if (res.ok) {
              const d = await res.json();
              setDraftText(d.message_draft);
              setWaLink(d.link);
            }
          } else {
            // Mock delivery update if no delivery order is set up
            const cust = customers.find(c => c.id === activeInvoice.customer_id);
            const msg = `Namaste ${cust ? cust.name : 'Customer'}, your delivery order for invoice #${activeInvoice.invoice_number} is packed and ready. Delivery helper Vijay will deliver it today. Thank you - Bharat Store.`;
            setDraftText(msg);
            setWaLink(`https://web.whatsapp.com/send?phone=91${cust ? cust.phone : ''}&text=${encodeURIComponent(msg)}`);
          }
        }
      } else if (templateType === 'supplier') {
        if (!selectedProductId) {
          alert("Please select a low stock product!");
          setLoading(false);
          return;
        }
        const res = await fetch(`${API_URL}/whatsapp/supplier-order`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ product_id: parseInt(selectedProductId), order_qty: parseInt(supplierQty) })
        });
        if (res.ok) {
          const d = await res.json();
          setDraftText(d.message_draft);
          setWaLink(d.link);
        }
      } else {
        // Offer templates: offer, festival, reactivate
        if (!selectedCustomerId) {
          alert("Please select a customer!");
          setLoading(false);
          return;
        }
        const res = await fetch(`${API_URL}/whatsapp/offer-message`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({
            customer_id: parseInt(selectedCustomerId),
            template_type: templateType,
            custom_offer: customOffer
          })
        });
        if (res.ok) {
          const d = await res.json();
          setDraftText(d.message_draft);
          setWaLink(d.link);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Re-generate draft whenever parameters change
  useEffect(() => {
    if (token) {
      // Auto-trigger preview when selections are complete
      if (templateType === 'reminder' && selectedInvoiceId) generateDraft();
      if (templateType === 'delivery' && selectedInvoiceId) generateDraft();
      if (templateType === 'supplier' && selectedProductId && supplierQty) generateDraft();
      if (['offer', 'festival', 'reactivate'].includes(templateType) && selectedCustomerId && customOffer) generateDraft();
    }
  }, [templateType, selectedCustomerId, selectedProductId, selectedInvoiceId, customOffer, supplierQty, token]);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(draftText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const templates = [
    { id: 'reminder', name: 'Credit Due Reminder', icon: Clock, desc: 'Send Hinglish pending balance notices' },
    { id: 'delivery', name: 'Delivery Dispatch Update', icon: Clock, desc: 'Notify packing and delivery executive names' },
    { id: 'offer', name: 'Normal Offer Promo', icon: Tag, desc: 'Custom percentage discount notifications' },
    { id: 'festival', name: 'Festival Celebration Wish', icon: Sparkles, desc: 'Wish customers and offer discounts' },
    { id: 'reactivate', name: 'Customer Reactivation', icon: Users, desc: 'Polite checkout reactivation alerts' },
    { id: 'supplier', name: 'Supplier Restock Order', icon: ShoppingBag, desc: 'Send supply requests to warehouse' }
  ];

  // Filtering pending invoices
  const pendingInvoices = invoices.filter(inv => inv.pending_amount > 0);

  return (
    <div className="space-y-6">
      
      {/* Title Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-800 tracking-tight">WhatsApp Draft Assistant</h1>
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Generate customer offer alerts, order updates, and credit reminder notes</p>
      </div>

      {/* Main Workspace split panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Side: Template selector */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">1. Choose Template Type</h3>
          <div className="grid grid-cols-1 gap-2">
            {templates.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => {
                    setTemplateType(t.id);
                    setDraftText('');
                  }}
                  className={`p-4 border rounded-2xl text-left transition-all flex items-start space-x-3 bg-white ${
                    templateType === t.id
                      ? 'border-primary-600 ring-2 ring-primary-100 shadow-sm'
                      : 'border-slate-100 hover:shadow-sm'
                  }`}
                >
                  <div className={`p-2 rounded-xl border ${templateType === t.id ? 'bg-primary-50 text-primary-700 border-primary-100' : 'bg-slate-50 text-slate-500'}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-800 leading-tight">{t.name}</h4>
                    <p className="text-[11px] text-slate-400 font-semibold pt-0.5 leading-snug">{t.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Side: Options and Preview Draft */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Options parameters Card */}
          <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm space-y-4">
            <h3 className="font-extrabold text-slate-800 text-sm uppercase tracking-wider">2. Fill Parameters</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Select Customer */}
              {['offer', 'festival', 'reactivate'].includes(templateType) && (
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Select Customer</label>
                  <select
                    value={selectedCustomerId}
                    onChange={(e) => setSelectedCustomerId(e.target.value)}
                    className="w-full p-2.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 bg-white"
                  >
                    <option value="">Choose Customer...</option>
                    {customers.map(c => (
                      <option key={c.id} value={c.id}>{c.name} {c.phone ? `(${c.phone})` : ''}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Select Invoice */}
              {['reminder', 'delivery'].includes(templateType) && (
                <div className="space-y-1 md:col-span-2">
                  <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">
                    {templateType === 'reminder' ? 'Select Credit Invoice' : 'Select Invoice Order'}
                  </label>
                  <select
                    value={selectedInvoiceId}
                    onChange={(e) => setSelectedInvoiceId(e.target.value)}
                    className="w-full p-2.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 bg-white"
                  >
                    <option value="">Select Invoice...</option>
                    {templateType === 'reminder' ? (
                      pendingInvoices.map(inv => (
                        <option key={inv.id} value={inv.id}>
                          {inv.invoice_number} ({inv.customer_name}) - Balance: ₹{inv.pending_amount.toFixed(2)}
                        </option>
                      ))
                    ) : (
                      invoices.map(inv => (
                        <option key={inv.id} value={inv.id}>
                          {inv.invoice_number} ({inv.customer_name}) - ₹{inv.grand_total.toFixed(2)}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              )}

              {/* Select Product for suppliers */}
              {templateType === 'supplier' && (
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Select Low Stock Product</label>
                  <select
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="w-full p-2.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 bg-white"
                  >
                    <option value="">Choose Product...</option>
                    {products.map(p => (
                      <option key={p.id} value={p.id}>{p.name} (Supplier: {p.supplier_name || 'N/A'})</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Supplier supply quantity */}
              {templateType === 'supplier' && (
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Restock Quantity</label>
                  <input
                    type="number"
                    value={supplierQty}
                    onChange={(e) => setSupplierQty(e.target.value)}
                    className="w-full p-2.5 border border-slate-200 rounded-xl text-xs font-semibold"
                  />
                </div>
              )}

              {/* Custom discounts text */}
              {['offer', 'festival', 'reactivate'].includes(templateType) && (
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Custom Offer Details</label>
                  <input
                    type="text"
                    value={customOffer}
                    onChange={(e) => setCustomOffer(e.target.value)}
                    placeholder="e.g. flat 10% off or Free Parle-G on buy of Atta"
                    className="w-full p-2.5 border border-slate-200 rounded-xl text-xs font-semibold"
                  />
                </div>
              )}

            </div>
          </div>

          {/* Preview and actions Card */}
          <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm space-y-4">
            <h3 className="font-extrabold text-slate-800 text-sm uppercase tracking-wider flex items-center space-x-2">
              <MessageSquare className="h-4.5 w-4.5 text-primary-600" />
              <span>3. Live Draft Preview</span>
            </h3>

            {loading ? (
              <div className="flex h-32 items-center justify-center">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary-600 border-t-transparent"></div>
              </div>
            ) : draftText ? (
              <div className="space-y-4 animate-fade-in">
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-xs font-semibold text-slate-700 font-mono leading-relaxed select-all">
                  {draftText}
                </div>
                <div className="flex space-x-3">
                  <button
                    onClick={copyToClipboard}
                    className="flex-1 flex items-center justify-center space-x-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 py-2.5 rounded-xl text-xs font-bold transition-all"
                  >
                    <ClipboardCopy className="h-4 w-4" />
                    <span>{copied ? "Copied to clipboard!" : "Copy message text"}</span>
                  </button>
                  <a
                    href={waLink}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 flex items-center justify-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-xl text-xs font-bold shadow-md transition-all"
                  >
                    <ExternalLink className="h-4 w-4" />
                    <span>Send via WhatsApp Web</span>
                  </a>
                </div>
              </div>
            ) : (
              <p className="text-xs font-bold text-slate-400 py-8 text-center bg-slate-50/20 rounded-xl border border-dashed border-slate-100">
                Please complete the parameter selections above to generate a message preview.
              </p>
            )}
          </div>

        </div>

      </div>

    </div>
  );
};

export default WhatsAppDrafts;
