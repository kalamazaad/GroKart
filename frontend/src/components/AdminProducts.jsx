import React, { useState, useEffect } from 'react';
import { Package, Plus, Search, Edit2, Trash2, RefreshCw, Layers, AlertCircle, X, Check } from 'lucide-react';
import { productsApi, inventoryApi } from '../services/api';

export default function AdminProducts({ onNotify }) {
  const [products, setProducts] = useState([]);
  const [inventoryMap, setInventoryMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState(null);

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [deletingProduct, setDeletingProduct] = useState(null);
  const [initInventoryProduct, setInitInventoryProduct] = useState(null);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    category: 'Dairy',
    price: '',
    stockQuantity: '',
  });

  const [initQuantity, setInitQuantity] = useState(50);
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [productsData, invData] = await Promise.all([
        productsApi.getAll().catch(() => []),
        inventoryApi.getAll().catch(() => []),
      ]);

      const map = {};
      if (Array.isArray(invData)) {
        invData.forEach((i) => {
          map[i.productId] = i.availableQuantity;
        });
      }
      setInventoryMap(map);

      if (Array.isArray(productsData)) {
        setProducts(productsData);
      } else {
        setProducts([]);
      }
    } catch (err) {
      setError(err.message || 'Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenAdd = () => {
    setFormData({
      name: '',
      category: 'Dairy',
      price: '',
      stockQuantity: '100',
    });
    setShowAddModal(true);
  };

  const handleOpenEdit = (p) => {
    setEditingProduct(p);
    setFormData({
      name: p.name,
      category: p.category || '',
      price: p.price,
      stockQuantity: p.stockQuantity,
    });
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        name: formData.name,
        category: formData.category,
        price: parseFloat(formData.price),
        stockQuantity: parseInt(formData.stockQuantity, 10),
      };

      if (editingProduct) {
        await productsApi.update(editingProduct.productId, payload);
        if (onNotify) {
          onNotify({
            type: 'success',
            message: `Product "${payload.name}" updated successfully`,
          });
        }
        setEditingProduct(null);
      } else {
        const created = await productsApi.create(payload);
        if (onNotify) {
          onNotify({
            type: 'success',
            message: `Product "${payload.name}" created (ID #${created.productId || ''})`,
          });
        }
        setShowAddModal(false);
      }
      await loadData();
    } catch (err) {
      if (onNotify) {
        onNotify({ type: 'error', message: err.message || 'Operation failed' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteProduct = async () => {
    if (!deletingProduct) return;
    setSubmitting(true);
    try {
      await productsApi.delete(deletingProduct.productId);
      if (onNotify) {
        onNotify({
          type: 'info',
          message: `Product #${deletingProduct.productId} deleted`,
        });
      }
      setDeletingProduct(null);
      await loadData();
    } catch (err) {
      if (onNotify) {
        onNotify({ type: 'error', message: err.message || 'Failed to delete product' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleInitInventory = async (e) => {
    e.preventDefault();
    if (!initInventoryProduct) return;
    setSubmitting(true);
    try {
      await inventoryApi.create({
        productId: initInventoryProduct.productId,
        availableQuantity: parseInt(initQuantity, 10),
      });
      if (onNotify) {
        onNotify({
          type: 'success',
          message: `Dark-store stock of ${initQuantity} initialized for Product #${initInventoryProduct.productId}`,
        });
      }
      setInitInventoryProduct(null);
      await loadData();
    } catch (err) {
      if (onNotify) {
        onNotify({ type: 'error', message: err.message || 'Failed to initialize inventory' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const filteredProducts = products.filter(
    (p) =>
      p.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      String(p.productId).includes(searchTerm)
  );

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#e8e8e8] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">GroKart SKU Catalog</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Master SKU catalog and reference stock figures across GroKart dark stores.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative w-full md:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search products by SKU, name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-[#e8e8e8] rounded-xl focus:outline-none focus:border-[#0c831f] focus:bg-white transition-all"
            />
          </div>

          <button
            onClick={loadData}
            title="Refresh"
            className="p-2 border border-[#e8e8e8] rounded-xl hover:bg-slate-50 text-slate-600 transition-colors shadow-2xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0c831f] hover:bg-[#076116] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Product
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-lg text-sm text-rose-800 flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
          <div>{error}</div>
        </div>
      )}

      {/* Table Card */}
      <div className="bg-white rounded-2xl border border-[#e8e8e8] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-700 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4">SKU / ID</th>
                <th className="py-3.5 px-4">Name</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4 text-right">Price</th>
                <th className="py-3.5 px-4 text-center">Catalog Stock</th>
                <th className="py-3.5 px-4 text-center">Dark-Store Live Stock</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && products.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-300" />
                    Loading products...
                  </td>
                </tr>
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No products found.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const darkStock = inventoryMap[p.productId];
                  const hasDarkStock = darkStock !== undefined;

                  return (
                    <tr key={p.productId} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-medium text-slate-900">
                        #{p.productId}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-900">
                        {p.name}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="text-xs px-2.5 py-0.5 rounded-full font-medium bg-slate-100 text-slate-700 border border-slate-200">
                          {p.category || 'General'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-medium text-slate-900">
                        ${Number(p.price).toFixed(2)}
                      </td>
                      <td className="py-3.5 px-4 text-center text-slate-600">
                        {p.stockQuantity}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {hasDarkStock ? (
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                              darkStock > 10
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : darkStock > 0
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                          >
                            <Layers className="w-3 h-3" />
                            {darkStock} available
                          </span>
                        ) : (
                          <button
                            onClick={() => {
                              setInitInventoryProduct(p);
                              setInitQuantity(50);
                            }}
                            className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 transition-colors"
                          >
                            <Plus className="w-3 h-3" />
                            Init Dark-Store Stock
                          </button>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleOpenEdit(p)}
                            className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-md transition-colors"
                            title="Edit Product"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeletingProduct(p)}
                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                            title="Delete Product"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {(showAddModal || editingProduct) && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-900">
                {editingProduct ? `Edit Product #${editingProduct.productId}` : 'Add New Product'}
              </h3>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setEditingProduct(null);
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Product Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Organic Whole Milk 1L"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                  >
                    <option value="Dairy">Dairy</option>
                    <option value="Produce">Produce</option>
                    <option value="Bakery">Bakery</option>
                    <option value="Beverages">Beverages</option>
                    <option value="Pantry">Pantry</option>
                    <option value="Snacks">Snacks</option>
                    <option value="Household">Household</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Price ($ USD)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    placeholder="3.49"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Catalog Stock Quantity
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  placeholder="100"
                  value={formData.stockQuantity}
                  onChange={(e) => setFormData({ ...formData, stockQuantity: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Reference catalog stock figure. Dark-store live available stock is tracked separately.
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    setEditingProduct(null);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-bold uppercase tracking-wider text-white bg-[#0c831f] hover:bg-[#076116] rounded-xl transition-all shadow-xs disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : editingProduct ? 'Update Product' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingProduct && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-[#e8e8e8] space-y-4">
            <h3 className="text-base font-bold text-slate-900">Delete Product</h3>
            <p className="text-sm text-slate-600">
              Are you sure you want to delete <span className="font-semibold text-slate-900">{deletingProduct.name}</span> (SKU #{deletingProduct.productId})? This action cannot be undone.
            </p>
            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingProduct(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleDeleteProduct}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl disabled:opacity-50"
              >
                {submitting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Initialize Dark-Store Inventory Modal */}
      {initInventoryProduct && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-[#e8e8e8]">
            <h3 className="text-base font-bold text-slate-900 mb-2">
              Initialize Dark-Store Stock
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Create an inventory record for SKU #{initInventoryProduct.productId} ({initInventoryProduct.name}) in the dark store fulfillment center.
            </p>

            <form onSubmit={handleInitInventory} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Initial Available Quantity
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={initQuantity}
                  onChange={(e) => setInitQuantity(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0c831f] focus:bg-white"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setInitInventoryProduct(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-bold uppercase tracking-wider text-white bg-[#0c831f] hover:bg-[#076116] rounded-xl shadow-xs disabled:opacity-50"
                >
                  {submitting ? 'Initializing...' : 'Initialize Stock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
