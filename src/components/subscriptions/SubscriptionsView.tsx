import React, { useState, useEffect, useMemo } from 'react';
import {
  Repeat,
  CalendarCheck,
  Plus,
  Trash2,
  ToggleLeft,
  ToggleRight,
  ChevronRight,
  Layers,
  ArrowUpDown,
  Info,
  Edit3,
  Check,
  X,
  History,
} from 'lucide-react';
import type {
  Category,
  Subcategory,
  Subscription,
  CreateSubscriptionInput,
  UpdateSubscriptionInput,
} from '../../types/index.ts';
import {
  formatCurrency,
  formatEuros,
  formatBolivares,
  formatMonthLabel,
  getCurrentYearMonth,
} from '../../utils/formatters.ts';

interface SubscriptionsViewProps {
  categories: Category[];
  subcategories: Subcategory[];
  subscriptions: Subscription[];
  selectedMonth: string;
  currentBcvRate: number;
  currentBcvEurRate: number;
  includeAnnualInMonthlyGlobal: boolean;
  onToggleGlobalAnnualInMonthly: () => void;
  onCreateSubscription: (data: CreateSubscriptionInput) => Promise<void>;
  onUpdateSubscription: (id: string, data: UpdateSubscriptionInput) => Promise<void>;
  onToggleSubscriptionMonthly: (id: string, includeInMonthly: boolean) => Promise<void>;
  onDeleteSubscription: (id: string) => Promise<void>;
  onOpenCategories: () => void;
}

export const SubscriptionsView: React.FC<SubscriptionsViewProps> = ({
  categories,
  subcategories,
  subscriptions,
  selectedMonth,
  currentBcvRate,
  currentBcvEurRate,
  includeAnnualInMonthlyGlobal,
  onToggleGlobalAnnualInMonthly,
  onCreateSubscription,
  onUpdateSubscription,
  onToggleSubscriptionMonthly,
  onDeleteSubscription,
  onOpenCategories,
}) => {
  // Estado formulario creación
  const [name, setName] = useState('');
  const [rawAmount, setRawAmount] = useState('');
  const [inputCurrency, setInputCurrency] = useState<'USD' | 'EUR' | 'VES'>('USD');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [includeInMonthly, setIncludeInMonthly] = useState<boolean>(true);
  const [billingDay, setBillingDay] = useState<string>('1');
  const [categoryId, setCategoryId] = useState<string>('');
  const [subcategoryId, setSubcategoryId] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Estado edición en línea de suscripciones
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editRawAmount, setEditRawAmount] = useState('');
  const [editCurrency, setEditCurrency] = useState<'USD' | 'EUR' | 'VES'>('USD');
  const [editCycle, setEditCycle] = useState<'monthly' | 'annual'>('monthly');
  const [editIncludeMonthly, setEditIncludeMonthly] = useState<boolean>(true);
  const [editBillingDay, setEditBillingDay] = useState<string>('1');
  const [editCategoryId, setEditCategoryId] = useState<string>('');
  const [editSubcategoryId, setEditSubcategoryId] = useState<string>('');
  const [priceChangeMode, setPriceChangeMode] = useState<'from_month' | 'all_history'>(
    'from_month'
  );
  const [effectiveFromMonth, setEffectiveFromMonth] = useState<string>(
    selectedMonth || getCurrentYearMonth()
  );
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  useEffect(() => {
    if (!categoryId && categories.length > 0) {
      setCategoryId(categories[0].id);
    }
  }, [categories, categoryId]);

  const availableSubcategories = useMemo(
    () => subcategories.filter((s) => s.category_id === categoryId),
    [subcategories, categoryId]
  );

  const editAvailableSubcategories = useMemo(
    () => subcategories.filter((s) => s.category_id === editCategoryId),
    [subcategories, editCategoryId]
  );

  useEffect(() => {
    setSubcategoryId('');
  }, [categoryId]);

  useEffect(() => {
    if (billingCycle === 'monthly') {
      setIncludeInMonthly(true);
    } else {
      setIncludeInMonthly(includeAnnualInMonthlyGlobal);
    }
  }, [billingCycle, includeAnnualInMonthlyGlobal]);

  const convertToUsd = (raw: string, curr: 'USD' | 'EUR' | 'VES'): number => {
    const val = parseFloat(raw);
    if (isNaN(val) || val <= 0) return 0;
    if (curr === 'USD') return val;
    if (curr === 'EUR') {
      const ves = currentBcvEurRate > 0 ? val * currentBcvEurRate : 0;
      return currentBcvRate > 0 ? ves / currentBcvRate : val;
    }
    return currentBcvRate > 0 ? val / currentBcvRate : 0;
  };

  const calculatedUsd = convertToUsd(rawAmount, inputCurrency);
  const hasValidAmount = calculatedUsd > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !hasValidAmount || !categoryId) {
      setError('Completa el nombre, monto y categoría');
      return;
    }
    if (inputCurrency !== 'USD' && currentBcvRate <= 0) {
      setError('No hay tasa BCV disponible para convertir a USD');
      return;
    }

    setSubmitting(true);
    try {
      await onCreateSubscription({
        name: name.trim(),
        category_id: categoryId,
        subcategory_id: subcategoryId || null,
        amount: Number(calculatedUsd.toFixed(2)),
        currency: 'USD',
        billing_cycle: billingCycle,
        include_in_monthly: includeInMonthly,
        billing_day: Math.min(31, Math.max(1, parseInt(billingDay, 10) || 1)),
      });
      setName('');
      setRawAmount('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear suscripción');
    } finally {
      setSubmitting(false);
    }
  };

  const startEditing = (sub: Subscription) => {
    setEditingId(sub.id);
    setEditName(sub.name);
    setEditCurrency('USD');
    setEditRawAmount(sub.amount.toFixed(2));
    setEditCycle(sub.billing_cycle);
    setEditIncludeMonthly(sub.include_in_monthly === 1);
    setEditBillingDay(String(sub.billing_day));
    setEditCategoryId(sub.category_id);
    setEditSubcategoryId(sub.subcategory_id || '');
    setPriceChangeMode('from_month');
    setEffectiveFromMonth(selectedMonth || getCurrentYearMonth());
    setEditError(null);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent, sub: Subscription) => {
    e.preventDefault();
    setEditError(null);

    const newUsd = convertToUsd(editRawAmount, editCurrency);
    if (!editName.trim() || newUsd <= 0 || !editCategoryId) {
      setEditError('Completa el nombre, monto válido y categoría.');
      return;
    }
    if (editCurrency !== 'USD' && currentBcvRate <= 0) {
      setEditError('No hay tasa BCV disponible para convertir a USD.');
      return;
    }

    const amountChanged = Math.abs(newUsd - sub.amount) >= 0.005;

    setEditSaving(true);
    try {
      await onUpdateSubscription(sub.id, {
        name: editName.trim(),
        category_id: editCategoryId,
        subcategory_id: editSubcategoryId || null,
        amount: Number(newUsd.toFixed(2)),
        currency: 'USD',
        billing_cycle: editCycle,
        include_in_monthly: editIncludeMonthly,
        billing_day: Math.min(31, Math.max(1, parseInt(editBillingDay, 10) || 1)),
        price_change_mode: amountChanged ? priceChangeMode : undefined,
        effective_from:
          amountChanged && priceChangeMode === 'from_month'
            ? effectiveFromMonth
            : undefined,
      });
      setEditingId(null);
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : 'Error al modificar la suscripción'
      );
    } finally {
      setEditSaving(false);
    }
  };

  const stats = useMemo(() => {
    let monthlyImpactUsd = 0;
    let separatedAnnualUsd = 0;
    let totalAnnualizedUsd = 0;
    let monthlyCount = 0;
    let annualCount = 0;

    for (const sub of subscriptions) {
      const isIncluded = sub.include_in_monthly === 1;
      if (sub.billing_cycle === 'monthly') {
        monthlyCount += 1;
        totalAnnualizedUsd += sub.amount * 12;
        if (isIncluded) {
          monthlyImpactUsd += sub.amount;
        } else {
          separatedAnnualUsd += sub.amount * 12;
        }
      } else {
        annualCount += 1;
        totalAnnualizedUsd += sub.amount;
        if (isIncluded) {
          monthlyImpactUsd += sub.amount / 12;
        } else {
          separatedAnnualUsd += sub.amount;
        }
      }
    }

    return {
      monthlyImpactUsd,
      separatedAnnualUsd,
      totalAnnualizedUsd,
      monthlyCount,
      annualCount,
    };
  }, [subscriptions]);

  const toVes = (usd: number) => (currentBcvRate > 0 ? usd * currentBcvRate : 0);
  const toEur = (usd: number) => {
    const ves = toVes(usd);
    return currentBcvEurRate > 0 && ves > 0 ? ves / currentBcvEurRate : 0;
  };

  return (
    <div className="space-y-6 pb-8">
      {/* 1. Cabecera de Página */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-primary-container border border-slate-800 flex items-center justify-center text-secondary-fixed shrink-0 shadow-xs">
            <Repeat className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-on-surface tracking-tight">
              Gestión de Suscripciones y Pagos Recurrentes
            </h1>
            <p className="text-xs sm:text-sm text-on-surface-variant mt-0.5">
              Control de compromisos periódicos, periodicidad de facturación e historial de cambios de precio.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-mono text-xs font-semibold bg-secondary-container/40 text-on-secondary-container border border-secondary/20">
            <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" />
            Moneda Base: USD ($) | Tasa BCV Activa
          </span>
        </div>
      </section>

      {/* 2. Tarjetas KPI de Resumen (3 Columnas) */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-primary-container text-on-primary rounded-2xl p-6 shadow-md flex flex-col justify-between relative overflow-hidden transition-transform hover:-translate-y-0.5 duration-200 border border-slate-800">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-secondary-fixed" />
                <span className="font-mono text-[11px] font-bold tracking-wider uppercase text-on-primary-container">
                  Sumado al Gasto Mensual
                </span>
              </div>
              <div className="p-1 text-on-primary-container">
                <ArrowUpDown className="w-4 h-4" />
              </div>
            </div>

            <div className="font-mono text-3xl font-extrabold tracking-tight mb-1 text-white font-tabular">
              {formatCurrency(stats.monthlyImpactUsd)}{' '}
              <span className="text-base font-medium text-on-primary-container">/ mes</span>
            </div>
            <p className="font-mono text-xs font-semibold text-on-primary-container tracking-wide font-tabular">
              {toEur(stats.monthlyImpactUsd) > 0
                ? `${formatEuros(toEur(stats.monthlyImpactUsd))} • `
                : ''}
              {formatBolivares(toVes(stats.monthlyImpactUsd))}
            </p>
          </div>

          <div className="mt-6 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
            <p className="text-[11px] text-on-primary-container leading-relaxed">
              Se agrega automáticamente al resumen mensual.
            </p>
            <span className="font-mono text-[10px] font-bold text-secondary-fixed bg-secondary/25 px-2.5 py-0.5 rounded-full border border-secondary-fixed/25 shrink-0">
              Activo
            </span>
          </div>
        </div>

        <div className="bg-surface-container-lowest border border-slate-200/80 rounded-2xl p-6 shadow-xs flex flex-col justify-between transition-transform hover:-translate-y-0.5 duration-200">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="font-mono text-[11px] font-bold tracking-wider uppercase text-on-surface-variant">
                Separado en Gasto Anual
              </span>
              <div className="p-1 text-amber-500">
                <CalendarCheck className="w-4 h-4" />
              </div>
            </div>

            <div className="font-mono text-3xl font-extrabold tracking-tight mb-1 text-on-surface font-tabular">
              {formatCurrency(stats.separatedAnnualUsd)}{' '}
              <span className="text-base font-medium text-outline">/ año</span>
            </div>
            <p className="font-mono text-xs font-medium text-on-surface-variant tracking-wide font-tabular">
              {toEur(stats.separatedAnnualUsd) > 0
                ? `${formatEuros(toEur(stats.separatedAnnualUsd))} • `
                : ''}
              {formatBolivares(toVes(stats.separatedAnnualUsd))}
            </p>
          </div>

          <div className="mt-6 pt-3 border-t border-slate-100">
            <p className="text-[11px] text-on-surface-variant leading-relaxed">
              Pagos anuales o recurrentes que elegiste mantener fuera del mes a mes.
            </p>
          </div>
        </div>

        <div className="bg-surface-container-lowest border border-slate-200/80 rounded-2xl p-6 shadow-xs flex flex-col justify-between transition-transform hover:-translate-y-0.5 duration-200">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="font-mono text-[11px] font-bold tracking-wider uppercase text-on-surface-variant">
                Costo Total Anualizado
              </span>
              <div className="p-1 text-secondary">
                <Layers className="w-4 h-4" />
              </div>
            </div>

            <div className="font-mono text-3xl font-extrabold tracking-tight mb-1 text-on-surface font-tabular">
              {formatCurrency(stats.totalAnnualizedUsd)}{' '}
              <span className="text-base font-medium text-outline">/ año</span>
            </div>
            <p className="font-mono text-xs font-medium text-on-surface-variant tracking-wide font-tabular">
              {formatBolivares(toVes(stats.totalAnnualizedUsd))}
            </p>
          </div>

          <div className="mt-6 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onToggleGlobalAnnualInMonthly}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
                includeAnnualInMonthlyGlobal
                  ? 'bg-secondary-container/40 text-on-secondary-container border-secondary/25 hover:bg-secondary-container/60'
                  : 'bg-surface-container-low text-on-surface border-slate-200/80 hover:bg-surface-container'
              }`}
            >
              <span className="truncate">
                {includeAnnualInMonthlyGlobal
                  ? 'Pagos anuales: Sumados al mes (÷12)'
                  : 'Pagos anuales: Separados del mes'}
              </span>
              {includeAnnualInMonthlyGlobal ? (
                <ToggleRight className="w-5 h-5 text-secondary shrink-0 ml-2" />
              ) : (
                <ToggleLeft className="w-5 h-5 text-outline shrink-0 ml-2" />
              )}
            </button>
          </div>
        </div>
      </section>

      {/* 3. Tarjeta de Formulario: Nueva Suscripción o Pago Recurrente */}
      <section className="bg-surface-container-lowest border border-slate-200/80 rounded-2xl p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-full bg-primary-container flex items-center justify-center text-white shrink-0">
              <Plus className="w-3.5 h-3.5" />
            </div>
            <h2 className="text-base font-bold text-on-surface tracking-tight">
              Nueva Suscripción o Pago Recurrente
            </h2>
          </div>

          <div className="w-full sm:w-auto inline-flex p-1 bg-surface-container-low rounded-xl gap-1 font-mono text-xs font-semibold">
            {([
              { id: 'USD', label: 'USD ($)' },
              { id: 'EUR', label: 'EUR (€ BCV)' },
              { id: 'VES', label: 'Bs. (BCV)' },
            ] as const).map((curr) => {
              const active = inputCurrency === curr.id;
              return (
                <button
                  key={curr.id}
                  type="button"
                  onClick={() => setInputCurrency(curr.id)}
                  className={`flex-1 sm:flex-none px-3 py-1 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-surface-container-lowest text-on-surface font-bold shadow-2xs border border-slate-200/80'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {curr.label}
                </button>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-6 xl:grid-cols-12 gap-4">
            <div className="sm:col-span-6 xl:col-span-4">
              <label
                htmlFor="subscription-name"
                className="block font-mono text-[11px] uppercase tracking-wider font-semibold text-on-surface-variant mb-1.5"
              >
                Servicio / Suscripción
              </label>
              <input
                id="subscription-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej: Netflix, Spotify, Dominio Web..."
                required
                className="w-full text-sm font-medium rounded-xl bg-surface-container-low border border-transparent focus:border-secondary/40 focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-secondary/20 py-2.5 px-3.5 text-on-surface placeholder:text-outline transition-all"
              />
            </div>

            <div className="sm:col-span-3 xl:col-span-2">
              <label
                htmlFor="subscription-amount"
                className="block font-mono text-[11px] uppercase tracking-wider font-semibold text-on-surface-variant mb-1.5"
              >
                Monto ({inputCurrency === 'USD' ? '$' : inputCurrency === 'EUR' ? '€' : 'Bs.'})
              </label>
              <input
                id="subscription-amount"
                type="number"
                step="0.01"
                min="0.01"
                value={rawAmount}
                onChange={(e) => setRawAmount(e.target.value)}
                placeholder="0.00"
                required
                className="w-full text-sm font-mono font-semibold font-tabular rounded-xl bg-surface-container-low border border-transparent focus:border-secondary/40 focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-secondary/20 py-2.5 px-3.5 text-on-surface placeholder:text-outline transition-all"
              />
            </div>

            <div className="sm:col-span-3 xl:col-span-2">
              <label
                htmlFor="subscription-cycle"
                className="block font-mono text-[11px] uppercase tracking-wider font-semibold text-on-surface-variant mb-1.5"
              >
                Ciclo de Cobro
              </label>
              <select
                id="subscription-cycle"
                value={billingCycle}
                onChange={(e) => setBillingCycle(e.target.value as 'monthly' | 'annual')}
                className="w-full text-sm font-medium rounded-xl bg-surface-container-low border border-transparent focus:border-secondary/40 focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-secondary/20 py-2.5 px-3 text-on-surface transition-all"
              >
                <option value="monthly">Mensual</option>
                <option value="annual">Anual</option>
              </select>
            </div>

            <div className="sm:col-span-2 xl:col-span-2">
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="subscription-category"
                  className="block font-mono text-[11px] uppercase tracking-wider font-semibold text-on-surface-variant"
                >
                  Categoría
                </label>
                <button
                  type="button"
                  onClick={onOpenCategories}
                  className="text-[11px] font-semibold text-secondary hover:underline cursor-pointer"
                >
                  + Editar
                </button>
              </div>
              <select
                id="subscription-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full text-sm font-medium rounded-xl bg-surface-container-low border border-transparent focus:border-secondary/40 focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-secondary/20 py-2.5 px-3 text-on-surface transition-all"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 xl:col-span-1">
              <label
                htmlFor="subscription-subcategory"
                className="block font-mono text-[11px] uppercase tracking-wider font-semibold text-on-surface-variant mb-1.5 truncate"
              >
                Subcat.
              </label>
              <select
                id="subscription-subcategory"
                value={subcategoryId}
                onChange={(e) => setSubcategoryId(e.target.value)}
                className="w-full text-sm font-medium rounded-xl bg-surface-container-low border border-transparent focus:border-secondary/40 focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-secondary/20 py-2.5 px-2.5 text-on-surface transition-all"
              >
                <option value="">General</option>
                {availableSubcategories.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 xl:col-span-1">
              <label
                htmlFor="subscription-day"
                className="block font-mono text-[11px] uppercase tracking-wider font-semibold text-on-surface-variant mb-1.5"
              >
                Día
              </label>
              <input
                id="subscription-day"
                type="number"
                min="1"
                max="31"
                value={billingDay}
                onChange={(e) => setBillingDay(e.target.value)}
                className="w-full text-sm font-mono font-semibold text-center rounded-xl bg-surface-container-low border border-transparent focus:border-secondary/40 focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-secondary/20 py-2.5 px-2 text-on-surface transition-all"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIncludeInMonthly((v) => !v)}
              className={`inline-flex items-center gap-2 font-semibold text-xs px-3.5 py-2 rounded-xl border transition-colors cursor-pointer text-left ${
                includeInMonthly
                  ? 'bg-secondary-container/35 border-secondary/25 text-on-secondary-container hover:bg-secondary-container/55'
                  : 'bg-amber-50 border-amber-200/80 text-amber-800 hover:bg-amber-100/70'
              }`}
            >
              {includeInMonthly ? (
                <>
                  <ToggleRight className="w-4 h-4 text-secondary shrink-0" />
                  <span>
                    Modo: <strong className="underline">Sumar al Gasto Mensual</strong>{' '}
                    {billingCycle === 'annual' ? '(prorrateado ÷ 12)' : ''}
                  </span>
                </>
              ) : (
                <>
                  <ToggleLeft className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    Modo: <strong className="underline">Mantener separado en Gasto Anual</strong>
                  </span>
                </>
              )}
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="bg-primary-container hover:bg-on-surface disabled:opacity-50 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-xs flex items-center gap-1.5 transition-all w-full sm:w-auto justify-center cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{submitting ? 'Guardando...' : 'Guardar Suscripción'}</span>
            </button>
          </div>
        </form>

        {error && (
          <p className="mt-3 text-xs text-on-error-container bg-error-container/60 px-3.5 py-2 rounded-lg border border-error/20">
            {error}
          </p>
        )}
      </section>

      {/* 4. Listado de Suscripciones Activas con Edición e Historial de Precios */}
      <section className="bg-surface-container-lowest border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-6 border-b border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-on-surface tracking-tight">
              Mis Suscripciones y Pagos Recurrentes ({subscriptions.length})
            </h3>
            <span className="font-mono text-xs font-semibold text-on-surface-variant bg-surface-container-low px-2.5 py-1 rounded-lg">
              Total activo: {subscriptions.length}
            </span>
          </div>
          <p className="text-xs text-on-surface-variant mt-1">
            Puedes editar cualquier suscripción y actualizar su precio a partir de un mes sin alterar lo gastado en meses anteriores
          </p>
        </div>

        {subscriptions.length === 0 ? (
          <div className="p-12 text-center text-sm text-on-surface-variant">
            No tienes suscripciones registradas. Añade tus pagos mensuales o anuales arriba.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {subscriptions.map((sub) => {
              const isEditing = editingId === sub.id;

              if (isEditing) {
                const editPreviewUsd = convertToUsd(editRawAmount, editCurrency);
                const amountChanged =
                  editPreviewUsd > 0 && Math.abs(editPreviewUsd - sub.amount) >= 0.005;

                return (
                  <form
                    key={sub.id}
                    onSubmit={(e) => handleSaveEdit(e, sub)}
                    className="p-5 sm:p-6 bg-surface-container-low/60 space-y-4 transition-all"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-mono font-bold text-secondary uppercase tracking-wider">
                        Modificando Suscripción
                      </span>

                      <div className="flex items-center gap-1 bg-surface-container-lowest p-1 rounded-lg border border-slate-200 text-xs font-mono">
                        {(['USD', 'EUR', 'VES'] as const).map((curr) => (
                          <button
                            key={curr}
                            type="button"
                            onClick={() => {
                              const usdNow =
                                editPreviewUsd > 0 ? editPreviewUsd : sub.amount;
                              setEditCurrency(curr);
                              if (curr === 'USD') {
                                setEditRawAmount(usdNow.toFixed(2));
                              } else if (curr === 'EUR') {
                                const eVal = toEur(usdNow);
                                setEditRawAmount(eVal > 0 ? eVal.toFixed(2) : '');
                              } else {
                                const vVal = toVes(usdNow);
                                setEditRawAmount(vVal > 0 ? vVal.toFixed(2) : '');
                              }
                            }}
                            className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                              editCurrency === curr
                                ? 'bg-secondary text-white'
                                : 'text-on-surface-variant hover:text-on-surface'
                            }`}
                          >
                            {curr === 'USD' ? 'USD ($)' : curr === 'EUR' ? 'EUR (€)' : 'Bs.'}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-6 gap-3">
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-mono uppercase text-on-surface-variant mb-1">
                          Servicio / Suscripción
                        </label>
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          required
                          className="w-full px-3 py-1.5 bg-surface-container-lowest rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-secondary/20"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-mono uppercase text-on-surface-variant mb-1">
                          Monto ({editCurrency === 'USD' ? '$' : editCurrency === 'EUR' ? '€' : 'Bs.'})
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          value={editRawAmount}
                          onChange={(e) => setEditRawAmount(e.target.value)}
                          required
                          className="w-full px-3 py-1.5 bg-surface-container-lowest rounded-lg border border-slate-200 text-sm font-mono font-semibold focus:outline-none focus:ring-2 focus:ring-secondary/20"
                        />
                      </div>

                      <div className="sm:col-span-1">
                        <label className="block text-[11px] font-mono uppercase text-on-surface-variant mb-1">
                          Día
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="31"
                          value={editBillingDay}
                          onChange={(e) => setEditBillingDay(e.target.value)}
                          required
                          className="w-full px-2.5 py-1.5 bg-surface-container-lowest rounded-lg border border-slate-200 text-sm font-mono text-center focus:outline-none focus:ring-2 focus:ring-secondary/20"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-mono uppercase text-on-surface-variant mb-1">
                          Ciclo
                        </label>
                        <select
                          value={editCycle}
                          onChange={(e) =>
                            setEditCycle(e.target.value as 'monthly' | 'annual')
                          }
                          className="w-full px-2.5 py-1.5 bg-surface-container-lowest rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-secondary/20"
                        >
                          <option value="monthly">Mensual</option>
                          <option value="annual">Anual</option>
                        </select>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-mono uppercase text-on-surface-variant mb-1">
                          Categoría
                        </label>
                        <select
                          value={editCategoryId}
                          onChange={(e) => {
                            setEditCategoryId(e.target.value);
                            setEditSubcategoryId('');
                          }}
                          className="w-full px-2.5 py-1.5 bg-surface-container-lowest rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-secondary/20"
                        >
                          {categories.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                              {cat.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-mono uppercase text-on-surface-variant mb-1">
                          Subcategoría
                        </label>
                        <select
                          value={editSubcategoryId}
                          onChange={(e) => setEditSubcategoryId(e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-surface-container-lowest rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-secondary/20"
                        >
                          <option value="">General</option>
                          {editAvailableSubcategories.map((subItem) => (
                            <option key={subItem.id} value={subItem.id}>
                              {subItem.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Selector de vigencia del cambio de precio */}
                    {amountChanged && (
                      <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-secondary/30 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-on-surface">
                            <History className="w-4 h-4 text-secondary" />
                            Detectado cambio de monto ({formatCurrency(sub.amount)} →{' '}
                            {formatCurrency(editPreviewUsd)})
                          </span>
                          <span className="font-mono text-[11px] text-secondary font-semibold">
                            Protección de historial
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <label
                            className={`flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-all ${
                              priceChangeMode === 'from_month'
                                ? 'bg-secondary-container/25 border-secondary'
                                : 'bg-surface-container-low/50 border-slate-200 hover:bg-surface-container-low'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`price-mode-${sub.id}`}
                              checked={priceChangeMode === 'from_month'}
                              onChange={() => setPriceChangeMode('from_month')}
                              className="mt-0.5 accent-secondary"
                            />
                            <div className="min-w-0 flex-1 space-y-1.5">
                              <span className="block text-xs font-bold text-on-surface">
                                Solo a partir de un mes (Recomendado)
                              </span>
                              <span className="block text-[11px] text-on-surface-variant leading-snug">
                                Conserva {formatCurrency(sub.amount)} en meses anteriores y aplica{' '}
                                {formatCurrency(editPreviewUsd)} desde el mes elegido.
                              </span>
                              {priceChangeMode === 'from_month' && (
                                <div className="pt-1 flex items-center gap-2">
                                  <span className="font-mono text-[11px] text-on-surface-variant">
                                    Vigente desde:
                                  </span>
                                  <input
                                    type="month"
                                    value={effectiveFromMonth}
                                    onChange={(e) => setEffectiveFromMonth(e.target.value)}
                                    required
                                    className="px-2 py-1 rounded-md border border-slate-200 bg-white font-mono text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary/20"
                                  />
                                </div>
                              )}
                            </div>
                          </label>

                          <label
                            className={`flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-all ${
                              priceChangeMode === 'all_history'
                                ? 'bg-amber-50/80 border-amber-400'
                                : 'bg-surface-container-low/50 border-slate-200 hover:bg-surface-container-low'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`price-mode-${sub.id}`}
                              checked={priceChangeMode === 'all_history'}
                              onChange={() => setPriceChangeMode('all_history')}
                              className="mt-0.5 accent-amber-600"
                            />
                            <div className="min-w-0">
                              <span className="block text-xs font-bold text-on-surface">
                                Aplicar a todo el historial
                              </span>
                              <span className="block text-[11px] text-on-surface-variant leading-snug mt-0.5">
                                Úsalo solo si estás corrigiendo un error de carga inicial (reemplaza meses anteriores).
                              </span>
                            </div>
                          </label>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200/70">
                      <button
                        type="button"
                        onClick={() => setEditIncludeMonthly((v) => !v)}
                        className={`inline-flex items-center gap-2 font-semibold text-xs px-3 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                          editIncludeMonthly
                            ? 'bg-secondary-container/35 border-secondary/25 text-on-secondary-container'
                            : 'bg-amber-50 border-amber-200/80 text-amber-800'
                        }`}
                      >
                        {editIncludeMonthly ? (
                          <>
                            <ToggleRight className="w-4 h-4 text-secondary" />
                            <span>En Gasto Mensual</span>
                          </>
                        ) : (
                          <>
                            <ToggleLeft className="w-4 h-4 text-amber-600" />
                            <span>Solo en Gasto Anual</span>
                          </>
                        )}
                      </button>

                      <div className="flex items-center gap-2 ml-auto">
                        <button
                          type="button"
                          onClick={cancelEditing}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-surface-container-lowest hover:bg-slate-100 text-on-surface-variant border border-slate-200 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          disabled={editSaving}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-secondary hover:bg-on-secondary-container disabled:opacity-50 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          {editSaving ? 'Guardando...' : 'Guardar cambios'}
                        </button>
                      </div>
                    </div>

                    {editError && (
                      <p className="text-xs text-on-error-container bg-error-container/60 px-3 py-1.5 rounded-lg">
                        {editError}
                      </p>
                    )}
                  </form>
                );
              }

              const isIncluded = sub.include_in_monthly === 1;
              const isAnnual = sub.billing_cycle === 'annual';
              const monthlyEquivalentUsd = isAnnual ? sub.amount / 12 : sub.amount;
              const pricePoints = (sub.price_history || []).filter(
                (p) => p.effective_from > '2000-01'
              );
              const latestChange =
                pricePoints.length > 0 ? pricePoints[pricePoints.length - 1] : null;
              const initialPoint = (sub.price_history || []).find(
                (p) => p.effective_from === '2000-01'
              );

              return (
                <div
                  key={sub.id}
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-surface-container-low/50 transition-colors"
                >
                  {/* Izquierda: Pill Periodicidad + Nombre + Categoría + Historial de precios */}
                  <div className="flex items-center gap-4 min-w-0">
                    <span
                      className={`inline-flex items-center justify-center px-3 py-1 rounded-xl font-mono text-xs font-bold border min-w-[78px] shrink-0 ${
                        isAnnual
                          ? 'bg-amber-50 text-amber-700 border-amber-200/80'
                          : 'bg-surface-container-low text-on-surface border-slate-200/80'
                      }`}
                    >
                      {isAnnual ? 'Anual' : 'Mensual'}
                    </span>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm font-bold text-on-surface truncate">
                          {sub.name}
                        </h4>
                        <span className="font-mono text-xs font-medium text-outline">
                          (Día {sub.billing_day})
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                        <span
                          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium"
                          style={{
                            backgroundColor: `${sub.category_color}18`,
                            color: sub.category_color,
                          }}
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: sub.category_color }}
                          />
                          <span>{sub.category_name}</span>
                          {sub.subcategory_name && (
                            <>
                              <ChevronRight className="w-3 h-3 opacity-70" />
                              <span className="font-semibold">{sub.subcategory_name}</span>
                            </>
                          )}
                        </span>

                        {latestChange && initialPoint && (
                          <span
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-container-low text-on-surface-variant font-mono text-[10px] font-medium"
                            title="Historial de cambios de precio registrado"
                          >
                            <History className="w-3 h-3 text-secondary" />
                            Antes {formatCurrency(initialPoint.amount)} →{' '}
                            {formatCurrency(latestChange.amount)} desde{' '}
                            {formatMonthLabel(latestChange.effective_from)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Derecha: Botón Toggle + Monto Tabular + Editar + Eliminar */}
                  <div className="flex items-center justify-between md:justify-end gap-3 sm:gap-5">
                    <button
                      type="button"
                      onClick={() => onToggleSubscriptionMonthly(sub.id, !isIncluded)}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                        isIncluded
                          ? 'text-on-secondary-container bg-secondary-container/35 border-secondary/25 hover:bg-secondary-container/55'
                          : 'text-amber-800 bg-amber-50/90 border-amber-300 hover:bg-amber-100'
                      }`}
                      title="Haz clic para cambiar entre sumar al gasto mensual o separar en gasto anual"
                    >
                      {isIncluded ? (
                        <>
                          <ToggleRight className="w-4 h-4 text-secondary shrink-0" />
                          <span>En Gasto Mensual</span>
                        </>
                      ) : (
                        <>
                          <ToggleLeft className="w-4 h-4 text-amber-600 shrink-0" />
                          <span>Solo en Gasto Anual</span>
                        </>
                      )}
                    </button>

                    <div className="text-right min-w-28 font-tabular">
                      <div className="font-mono text-sm font-bold text-on-surface">
                        {formatCurrency(sub.amount)}{' '}
                        <span className="text-xs font-medium text-outline">
                          /{isAnnual ? 'año' : 'mes'}
                        </span>
                      </div>
                      {isAnnual && isIncluded && (
                        <div className="font-mono text-[11px] font-semibold text-secondary">
                          Suma {formatCurrency(monthlyEquivalentUsd)}/mes
                        </div>
                      )}
                      <div className="font-mono text-[11px] font-medium text-on-surface-variant">
                        {formatBolivares(toVes(sub.amount))}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditing(sub)}
                        className="p-2 text-slate-400 hover:text-secondary hover:bg-secondary/10 rounded-xl transition-colors cursor-pointer"
                        title="Modificar suscripción o actualizar precio"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSubscription(sub.id)}
                        className="p-2 text-slate-300 hover:text-error hover:bg-error-container/40 rounded-xl transition-colors cursor-pointer"
                        title="Eliminar Suscripción"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pie informativo */}
        <div className="p-4 bg-surface-container-low/50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-on-surface-variant">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-secondary shrink-0" />
            <span>
              Al subir o bajar el precio de una suscripción a partir de un mes, los meses anteriores conservan el monto exacto que pagaste.
            </span>
          </div>
          <span className="font-mono text-xs font-semibold text-on-surface">
            {stats.monthlyCount} mensuales · {stats.annualCount} anuales
          </span>
        </div>
      </section>
    </div>
  );
};
