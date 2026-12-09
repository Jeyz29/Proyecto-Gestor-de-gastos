import React, { useState } from 'react';
import {
  X,
  Trash2,
  Plus,
  Tag,
  ChevronDown,
  ChevronRight,
  Edit3,
  Check,
  CornerDownRight,
} from 'lucide-react';
import type {
  Category,
  Subcategory,
  CreateCategoryInput,
  CreateSubcategoryInput,
} from '../../types/index.ts';

interface CategoryManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  subcategories: Subcategory[];
  onCreateCategory: (data: CreateCategoryInput) => Promise<void>;
  onUpdateCategory: (id: string, data: CreateCategoryInput) => Promise<void>;
  onDeleteCategory: (id: string) => Promise<void>;
  onCreateSubcategory: (data: CreateSubcategoryInput) => Promise<void>;
  onUpdateSubcategory: (id: string, name: string) => Promise<void>;
  onDeleteSubcategory: (id: string) => Promise<void>;
}

const PRESET_COLORS = [
  { hex: '#10B981', label: 'Esmeralda' },
  { hex: '#3B82F6', label: 'Azul' },
  { hex: '#F59E0B', label: 'Ámbar' },
  { hex: '#8B5CF6', label: 'Púrpura' },
  { hex: '#EF4444', label: 'Rojo' },
  { hex: '#EC4899', label: 'Rosa' },
  { hex: '#06B6D4', label: 'Cian' },
  { hex: '#64748B', label: 'Pizarra' },
];

export const CategoryManagerModal: React.FC<CategoryManagerModalProps> = ({
  isOpen,
  onClose,
  categories,
  subcategories,
  onCreateCategory,
  onUpdateCategory,
  onDeleteCategory,
  onCreateSubcategory,
  onUpdateSubcategory,
  onDeleteSubcategory,
}) => {
  const [name, setName] = useState('');
  const [color, setColor] = useState(PRESET_COLORS[0].hex);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Estado para expandir/colapsar las subcategorías de una categoría
  const [expandedCatId, setExpandedCatId] = useState<string | null>(null);

  // Edición de categoría padre
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editCatName, setEditCatName] = useState('');
  const [editCatColor, setEditCatColor] = useState('');

  // Nueva subcategoría por categoría
  const [newSubName, setNewSubName] = useState('');

  // Edición de subcategoría
  const [editingSubId, setEditingSubId] = useState<string | null>(null);
  const [editSubName, setEditSubName] = useState('');

  if (!isOpen) return null;

  const handleSubmitCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setError(null);
    setSubmitting(true);
    try {
      await onCreateCategory({ name: name.trim(), color });
      setName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear categoría');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEditCategory = async (catId: string) => {
    if (!editCatName.trim()) return;
    setError(null);
    try {
      await onUpdateCategory(catId, { name: editCatName.trim(), color: editCatColor });
      setEditingCatId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al editar categoría');
    }
  };

  const handleDeleteCat = async (id: string) => {
    setError(null);
    try {
      await onDeleteCategory(id);
      if (expandedCatId === id) {
        setExpandedCatId(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar');
    }
  };

  const handleAddSub = async (e: React.FormEvent, categoryId: string) => {
    e.preventDefault();
    if (!newSubName.trim()) return;
    setError(null);
    try {
      await onCreateSubcategory({
        category_id: categoryId,
        name: newSubName.trim(),
      });
      setNewSubName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear subcategoría');
    }
  };

  const handleSaveEditSub = async (subId: string) => {
    if (!editSubName.trim()) return;
    setError(null);
    try {
      await onUpdateSubcategory(subId, editSubName.trim());
      setEditingSubId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al editar subcategoría');
    }
  };

  const handleDeleteSub = async (subId: string) => {
    setError(null);
    try {
      await onDeleteSubcategory(subId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar subcategoría');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="categories-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(15,23,42,0.45)] dark:bg-[rgba(1,15,31,0.75)] backdrop-blur-sm p-3 sm:p-4"
    >
      <div className="w-full max-w-[540px] bg-[#ffffff] dark:bg-[#0d1c2d] rounded-2xl border border-[#e2e8f0] dark:border-[#1e293b] shadow-2xl dark:shadow-[0_25px_50px_-12px_rgba(0,0,0,0.7)] overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header estilo Stitch */}
        <header className="px-5 sm:px-6 pt-5 sm:pt-6 pb-4 sm:pb-5 flex items-start justify-between gap-4 border-b border-[#f1f5f9] dark:border-[#1e293b] shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-emerald-600 dark:text-[#4edea3]"
            >
              <Tag className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="categories-modal-title"
                className="text-[18px] font-bold text-[#0f172a] dark:text-[#f8fafc] leading-tight tracking-tight truncate"
              >
                Categorías y Subcategorías
              </h2>
              <p className="mt-1 text-[13px] text-[#64748b] dark:text-[#94a3b8] leading-snug">
                Crea o modifica categorías y sus divisiones (ej. Proteína, Verduras...)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            className="p-1.5 -mr-1.5 -mt-1 text-[#94a3b8] hover:text-[#334155] hover:bg-[#f1f5f9] dark:hover:text-[#f8fafc] dark:hover:bg-[#1c2b3c] rounded-lg transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* Cuerpo scrolleable */}
        <div className="px-5 sm:px-6 py-5 space-y-6 overflow-y-auto">
          {/* Sección: Nueva Categoría Principal */}
          <form
            onSubmit={handleSubmitCategory}
            className="bg-[#f8fafc] dark:bg-[#122131] border border-[#e2e8f0]/80 dark:border-[#1e293b] rounded-xl p-4"
          >
            <label
              htmlFor="new-category-input"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#64748b] dark:text-[#94a3b8] mb-3"
            >
              Nueva Categoría Principal
            </label>

            <div className="flex items-center gap-2.5">
              <input
                id="new-category-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej: Gimnasio, Mascotas, Educación..."
                className="flex-1 min-w-0 h-10 px-3.5 text-sm bg-[#ffffff] dark:bg-[#051424] border border-[#e2e8f0] dark:border-[#334155] rounded-lg text-[#0f172a] dark:text-[#f8fafc] placeholder:text-[#94a3b8] dark:placeholder:text-[#64748b] focus:outline-none focus:ring-2 focus:ring-[#0f172a]/10 focus:border-[#0f172a] dark:focus:ring-[#4edea3]/20 dark:focus:border-[#4edea3] transition-all"
                required
              />
              <button
                type="submit"
                disabled={submitting || !name.trim()}
                className="h-10 px-4 bg-[#0f172a] hover:bg-[#1e293b] active:bg-[#020617] text-white dark:bg-[#4edea3] dark:hover:bg-[#6ffbbe] dark:active:bg-[#10b981] dark:text-[#003824] disabled:opacity-45 text-sm font-semibold rounded-lg inline-flex items-center gap-1.5 shadow-sm transition-colors shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.25]" />
                <span>Crear</span>
              </button>
            </div>

            {/* Selector de Colores */}
            <div className="mt-3.5 flex items-center gap-3 flex-wrap">
              <span className="text-xs font-medium text-[#64748b] dark:text-[#94a3b8]">
                Color:
              </span>
              <div
                role="radiogroup"
                aria-label="Color de categoría"
                className="flex items-center gap-2 flex-wrap"
              >
                {PRESET_COLORS.map((preset) => {
                  const isSelected = color === preset.hex;
                  return (
                    <button
                      key={preset.hex}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      aria-label={preset.label}
                      onClick={() => setColor(preset.hex)}
                      className={`w-6 h-6 rounded-full transition-all cursor-pointer ${
                        isSelected
                          ? 'ring-2 ring-[#0f172a] ring-offset-2 ring-offset-[#f8fafc] dark:ring-[#f8fafc] dark:ring-offset-[#122131]'
                          : 'hover:scale-105'
                      }`}
                      style={{ backgroundColor: preset.hex }}
                    />
                  );
                })}
              </div>
            </div>
          </form>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-[#93000a]/25 border border-red-200 dark:border-[#93000a]/50 text-xs text-red-700 dark:text-[#ffb4ab]">
              {error}
            </div>
          )}

          {/* Sección: Categorías Existentes */}
          <section aria-labelledby="existing-categories-heading">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
              <h3
                id="existing-categories-heading"
                className="text-[11px] font-bold uppercase tracking-wider text-[#64748b] dark:text-[#94a3b8]"
              >
                Categorías Existentes ({categories.length})
              </h3>
              <span className="text-[11px] text-[#94a3b8] dark:text-[#64748b]">
                Haz clic en una categoría para ver/agregar subcategorías
              </span>
            </div>

            <div className="space-y-2">
              {categories.map((cat) => {
                const catSubs = subcategories.filter((s) => s.category_id === cat.id);
                const isExpanded = expandedCatId === cat.id;
                const isEditingCat = editingCatId === cat.id;

                return (
                  <div
                    key={cat.id}
                    className={`rounded-xl overflow-hidden border transition-colors bg-[#ffffff] dark:bg-[#122131] ${
                      isExpanded
                        ? 'border-[#cbd5e1] dark:border-[#334155]'
                        : 'border-[#e2e8f0] hover:border-[#cbd5e1] dark:border-[#1e293b] dark:hover:border-[#334155]'
                    }`}
                  >
                    {/* Fila de Categoría */}
                    <div className="group flex items-center justify-between px-3.5 py-2.5 hover:bg-[#f8fafc] dark:hover:bg-[#1c2b3c]/60 transition-colors">
                      {isEditingCat ? (
                        <div className="flex-1 flex flex-wrap items-center gap-2 pr-1">
                          <input
                            type="text"
                            value={editCatName}
                            onChange={(e) => setEditCatName(e.target.value)}
                            className="flex-1 min-w-36 h-8 px-2.5 bg-[#ffffff] dark:bg-[#051424] border border-[#cbd5e1] dark:border-[#4edea3]/60 rounded-lg text-sm text-[#0f172a] dark:text-[#f8fafc] focus:outline-none focus:ring-2 focus:ring-[#0f172a]/10 dark:focus:ring-[#4edea3]/20"
                            autoFocus
                          />
                          <div className="flex items-center gap-1.5">
                            {PRESET_COLORS.map((c) => (
                              <button
                                key={c.hex}
                                type="button"
                                aria-label={c.label}
                                onClick={() => setEditCatColor(c.hex)}
                                className={`w-4 h-4 rounded-full cursor-pointer transition-transform ${
                                  editCatColor === c.hex
                                    ? 'ring-2 ring-[#0f172a] dark:ring-[#f8fafc] ring-offset-1 ring-offset-[#ffffff] dark:ring-offset-[#122131] scale-110'
                                    : 'hover:scale-110'
                                }`}
                                style={{ backgroundColor: c.hex }}
                              />
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleSaveEditCategory(cat.id)}
                            className="p-1.5 text-emerald-600 dark:text-[#4edea3] hover:bg-emerald-50 dark:hover:bg-[#4edea3]/15 rounded-lg cursor-pointer transition-colors"
                            title="Guardar cambios"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingCatId(null)}
                            className="p-1.5 text-[#94a3b8] hover:text-[#334155] hover:bg-[#f1f5f9] dark:hover:text-[#f8fafc] dark:hover:bg-[#273647] rounded-lg cursor-pointer transition-colors"
                            title="Cancelar"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setExpandedCatId(isExpanded ? null : cat.id);
                              setNewSubName('');
                            }}
                            className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                          >
                            {isExpanded ? (
                              <ChevronDown className="w-4 h-4 text-[#64748b] dark:text-[#d4e4fa] shrink-0 transition-colors" />
                            ) : (
                              <ChevronRight className="w-4 h-4 text-[#94a3b8] dark:text-[#64748b] group-hover:text-[#475569] dark:group-hover:text-[#d4e4fa] shrink-0 transition-colors" />
                            )}
                            <span
                              aria-hidden="true"
                              className="w-3 h-3 rounded-full shrink-0"
                              style={{ backgroundColor: cat.color }}
                            />
                            <span className="text-sm font-semibold text-[#1e293b] dark:text-[#f8fafc] truncate">
                              {cat.name}
                            </span>
                            <span className="px-2 py-0.5 text-[11px] font-medium bg-[#f1f5f9] text-[#64748b] dark:bg-[#1c2b3c] dark:text-[#94a3b8] dark:border dark:border-[#334155]/60 rounded-full shrink-0">
                              {catSubs.length} sub.
                            </span>
                          </button>

                          <div className="flex items-center gap-1 ml-2 shrink-0">
                            <button
                              type="button"
                              aria-label={`Editar ${cat.name}`}
                              onClick={() => {
                                setEditingCatId(cat.id);
                                setEditCatName(cat.name);
                                setEditCatColor(cat.color);
                              }}
                              className="p-1.5 text-[#94a3b8] hover:text-[#0f172a] hover:bg-[#f1f5f9] dark:hover:text-[#f8fafc] dark:hover:bg-[#273647] rounded-lg transition-colors cursor-pointer"
                              title="Editar nombre o color de categoría"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Eliminar ${cat.name}`}
                              onClick={() => handleDeleteCat(cat.id)}
                              className="p-1.5 text-[#94a3b8] hover:text-red-600 hover:bg-red-50 dark:hover:text-[#ffb4ab] dark:hover:bg-[#93000a]/30 rounded-lg transition-colors cursor-pointer"
                              title="Eliminar categoría"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>

                    {/* Panel desplegable de Subcategorías */}
                    {isExpanded && (
                      <div className="p-3.5 bg-[#f8fafc]/80 dark:bg-[#091524]/70 border-t border-[#f1f5f9] dark:border-[#1e293b] space-y-3">
                        {catSubs.length === 0 ? (
                          <p className="text-xs text-[#94a3b8] dark:text-[#64748b] italic pl-2">
                            Sin subcategorías aún. Añade una abajo (ej. Proteína, Verduras...).
                          </p>
                        ) : (
                          <div className="space-y-1.5">
                            {catSubs.map((sub) => {
                              const isEditingSub = editingSubId === sub.id;
                              return (
                                <div
                                  key={sub.id}
                                  className="flex items-center justify-between pl-3 pr-2 py-1.5 rounded-lg bg-[#ffffff] dark:bg-[#122131] border border-[#e2e8f0]/75 dark:border-[#1e293b] hover:border-[#cbd5e1] dark:hover:border-[#334155] transition-colors"
                                >
                                  {isEditingSub ? (
                                    <div className="flex items-center gap-1.5 flex-1">
                                      <input
                                        type="text"
                                        value={editSubName}
                                        onChange={(e) => setEditSubName(e.target.value)}
                                        className="flex-1 px-2.5 py-1 bg-[#ffffff] dark:bg-[#051424] border border-[#cbd5e1] dark:border-[#4edea3]/60 rounded-md text-xs text-[#0f172a] dark:text-[#f8fafc] focus:outline-none"
                                        autoFocus
                                      />
                                      <button
                                        type="button"
                                        onClick={() => handleSaveEditSub(sub.id)}
                                        className="p-1 text-emerald-600 dark:text-[#4edea3] hover:bg-emerald-50 dark:hover:bg-[#4edea3]/15 rounded cursor-pointer"
                                        title="Guardar"
                                      >
                                        <Check className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setEditingSubId(null)}
                                        className="p-1 text-[#94a3b8] hover:text-[#334155] dark:hover:text-[#f8fafc] hover:bg-[#f1f5f9] dark:hover:bg-[#273647] rounded cursor-pointer"
                                        title="Cancelar"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  ) : (
                                    <>
                                      <div className="flex items-center gap-2 text-xs font-medium text-[#334155] dark:text-[#e2e8f0] min-w-0">
                                        <CornerDownRight className="w-3.5 h-3.5 text-[#94a3b8] dark:text-[#64748b] shrink-0" />
                                        <span className="truncate">{sub.name}</span>
                                      </div>
                                      <div className="flex items-center gap-1 shrink-0">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setEditingSubId(sub.id);
                                            setEditSubName(sub.name);
                                          }}
                                          className="p-1 text-[#94a3b8] hover:text-[#0f172a] dark:hover:text-[#f8fafc] hover:bg-[#f1f5f9] dark:hover:bg-[#273647] rounded cursor-pointer transition-colors"
                                          title="Renombrar subcategoría"
                                        >
                                          <Edit3 className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteSub(sub.id)}
                                          className="p-1 text-[#94a3b8] hover:text-red-600 dark:hover:text-[#ffb4ab] hover:bg-red-50 dark:hover:bg-[#93000a]/30 rounded cursor-pointer transition-colors"
                                          title="Eliminar subcategoría"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Formulario rápido para añadir subcategoría */}
                        <form
                          onSubmit={(e) => handleAddSub(e, cat.id)}
                          className="flex items-center gap-2 pt-0.5"
                        >
                          <input
                            type="text"
                            value={newSubName}
                            onChange={(e) => setNewSubName(e.target.value)}
                            placeholder={`Nueva subcategoría en ${cat.name}...`}
                            className="flex-1 min-w-0 h-9 px-3 rounded-lg bg-[#ffffff] dark:bg-[#051424] border border-[#e2e8f0] dark:border-[#334155] text-xs text-[#0f172a] dark:text-[#f8fafc] placeholder:text-[#94a3b8] dark:placeholder:text-[#64748b] focus:outline-none focus:ring-2 focus:ring-[#0f172a]/10 focus:border-[#0f172a] dark:focus:ring-[#4edea3]/20 dark:focus:border-[#4edea3] transition-all"
                          />
                          <button
                            type="submit"
                            disabled={!newSubName.trim()}
                            className="inline-flex items-center gap-1 h-9 px-3 bg-[#0f172a] hover:bg-[#1e293b] text-white dark:bg-[#4edea3] dark:hover:bg-[#6ffbbe] dark:text-[#003824] disabled:opacity-40 text-xs font-semibold rounded-lg transition-colors cursor-pointer shrink-0"
                          >
                            <Plus className="w-3.5 h-3.5 stroke-[2.25]" />
                            <span className="hidden sm:inline">Subcategoría</span>
                            <span className="sm:hidden">Añadir</span>
                          </button>
                        </form>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
