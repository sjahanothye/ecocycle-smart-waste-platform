'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Loader2, Eye, Search, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import type { WasteCategory } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { ConfirmDialog, Modal } from '@/components/ui/Modal';
import { ImageUploadField } from '@/components/shared/ImageUploadField';

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<WasteCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [viewTarget, setViewTarget] = useState<WasteCategory | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<WasteCategory | null>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [pricePerKg, setPricePerKg] = useState('');
  const [acceptedItemsText, setAcceptedItemsText] = useState('');
  const [isActive, setIsActive] = useState(true);

  const [deleteTarget, setDeleteTarget] = useState<WasteCategory | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ success: boolean; data: WasteCategory[] }>(
        '/api/admin/categories'
      );
      setCategories(res.data);
    } catch {
      toast.error('Failed to load waste categories');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setImage('');
    setPricePerKg('1.00');
    setAcceptedItemsText('');
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (cat: WasteCategory) => {
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description);
    setImage(cat.image);
    setPricePerKg(String(cat.pricePerKg));
    setAcceptedItemsText((cat.acceptedItems || []).join(', '));
    setIsActive(cat.isActive);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!image.trim()) {
      toast.error('Category image is required.');
      return;
    }

    const acceptedItems = acceptedItemsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        image: image.trim(),
        pricePerKg: Number(pricePerKg),
        acceptedItems,
        isActive,
      };

      if (editing) {
        await apiFetch(`/api/admin/categories/${editing._id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        toast.success('Waste category updated');
      } else {
        await apiFetch('/api/admin/categories', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        toast.success('Waste category created');
      }
      setModalOpen(false);
      await loadCategories();
    } catch (err) {
      toast.error((err as Error).message || 'Failed to save category');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await apiFetch<{ success: boolean; message: string }>(
        `/api/admin/categories/${deleteTarget._id}`,
        { method: 'DELETE' }
      );
      toast.success(res.message);
      setDeleteTarget(null);
      await loadCategories();
    } catch (err) {
      toast.error((err as Error).message || 'Failed to delete category');
    } finally {
      setDeleting(false);
    }
  };

  const filteredCategories = categories.filter((c) => {
    const matchesSearch =
      !search.trim() ||
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.description.toLowerCase().includes(search.toLowerCase());
    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'ACTIVE' && c.isActive) ||
      (statusFilter === 'INACTIVE' && !c.isActive);
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Manage Waste Categories
          </h2>
          <p className="text-sm text-slate-500">
            Create, edit, activate/deactivate, or remove unused waste streams
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800"
        >
          <Plus className="h-4 w-4" />
          Add Category
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search categories..."
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')
          }
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active Categories</option>
          <option value="INACTIVE">Inactive Categories</option>
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price / kg</th>
                  <th className="px-4 py-3">Accepted Examples</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCategories.map((cat) => (
                  <tr key={cat._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={cat.image}
                          alt={cat.name}
                          className="h-11 w-11 rounded-xl object-cover"
                        />
                        <div>
                          <p className="font-bold text-slate-900">{cat.name}</p>
                          <p className="max-w-xs truncate text-xs text-slate-500">
                            {cat.description}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-semibold text-indigo-800">
                      {formatCurrency(cat.pricePerKg)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {cat.acceptedItems?.slice(0, 3).join(', ') || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          cat.isActive
                            ? 'bg-indigo-100 text-indigo-800'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {cat.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setViewTarget(cat)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(cat)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(cat)}
                          className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                          title="Delete or Deactivate"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Waste Category' : 'Create Waste Category'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Category Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Description *
            </label>
            <textarea
              rows={2}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Price per kg (৳) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={pricePerKg}
                onChange={(e) => setPricePerKg(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 rounded text-indigo-700"
                />
                Active Category
              </label>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Examples of Accepted Waste (comma separated)
            </label>
            <input
              type="text"
              value={acceptedItemsText}
              onChange={(e) => setAcceptedItemsText(e.target.value)}
              placeholder="PET bottles, HDPE containers, Packaging wrap"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <ImageUploadField
            label="Category Image"
            required
            value={image}
            onChange={setImage}
            folder="categories"
          />

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800 disabled:opacity-50"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editing ? 'Save Changes' : 'Create Category'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete / Deactivate Category"
        message={`Are you sure you want to remove "${deleteTarget?.name}"? If it is already used in collection records, it will be deactivated instead of deleted.`}
        confirmLabel="Proceed"
      />

      <Modal
        open={Boolean(viewTarget)}
        onClose={() => setViewTarget(null)}
        title={viewTarget?.name || ''}
        description={
          viewTarget
            ? `Rate: ${formatCurrency(viewTarget.pricePerKg)}/kg • Status: ${viewTarget.isActive ? 'Active' : 'Inactive'}`
            : ''
        }
      >
        {viewTarget && (
          <div className="space-y-4">
            <img
              src={viewTarget.image}
              alt={viewTarget.name}
              className="h-52 w-full rounded-xl object-cover"
            />
            <p className="text-sm text-slate-600">{viewTarget.description}</p>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Accepted Items
              </h4>
              <ul className="mt-2 space-y-1.5">
                {(viewTarget.acceptedItems?.length
                  ? viewTarget.acceptedItems
                  : ['No specific examples listed']
                ).map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-2 text-sm text-slate-700"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-indigo-600" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
