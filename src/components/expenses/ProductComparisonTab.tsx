import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  X,
  TrendingUp,
  TrendingDown,
  Minus,
  ChevronDown,
  ChevronRight,
  Package,
  Repeat,
  Award,
  ArrowUpDown,
  RotateCcw,
  Calendar,
} from 'lucide-react';
import type { Category, Expense } from '../../types/index.ts';
import { api } from '../../services/api.ts';
import {
  formatCurrency,
  formatBolivares,
  formatMonthLabel,
  formatShortDate,
} from '../../utils/formatters.ts';

interface ProductComparisonTabProps {
  selectedMonth: string;
  previousMonth: string;
  categories: Category[];
  currentBcvRate: number;
  showSecondaryCurrency: boolean;
}

interface ProductComparisonRow {
  key: string;
  displayName: string;
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  subcategoryName: string | null;
  currentCount: number;
  previousCount: number;
  diffCount: number;
  currentUsd: number;
  previousUsd: number;
  diffUsd: number;
  diffPercent: number | null;
  currentAvgUsd: number;
  previousAvgUsd: number;
  currentItems: Expense[];
  previousItems: Expense[];
}

const normalizeProductKey = (text: string): string =>
  text
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');

export const ProductComparisonTab: React.FC<ProductComparisonTabProps> = ({
  selectedMonth,
  previousMonth,
  categories,
  currentBcvRate,
  showSecondaryCurrency,
}) => {
  const [currentExpenses, setCurrentExpenses] = useState<Expense[]>([]);
  const [previousExpenses, setPreviousExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filtros y ordenamiento
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [frequencyFilter, setFrequencyFilter] = useState<
    'all' | 'min2' | 'min3' | 'increased' | 'new_only' | 'stopped'
  >('all');
  const [sortBy, setSortBy] = useState<
    | 'count_desc'
    | 'count_asc'
    | 'prev_count_desc'
    | 'prev_count_asc'
    | 'usd_desc'
    | 'count_diff_desc'
    | 'count_diff_asc'
    | 'usd_diff_desc'
    | 'alpha'
  >('count_desc');
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setExpandedKey(null);

    Promise.all([api.getExpenses(selectedMonth), api.getExpenses(previousMonth)])
      .then(([curr, prev]) => {
        if (cancelled) return;
        setCurrentExpenses(curr);
        setPreviousExpenses(prev);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('Error cargando gastos para comparativa por producto:', err);
        setError('No se pudieron cargar los movimientos de ambos meses.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedMonth, previousMonth]);

  // Agrupación por producto normalizado (Mes Actual vs Mes Anterior)
  const productRows = useMemo<ProductComparisonRow[]>(() => {
    const map = new Map<
      string,
      {
        displayName: string;
        categoryId: string;
        categoryName: string;
        categoryColor: string;
        subcategoryName: string | null;
        currentItems: Expense[];
        previousItems: Expense[];
      }
    >();

    const addExpense = (exp: Expense, bucket: 'current' | 'previous') => {
      const rawName = (exp.description || 'Sin descripción').trim();
      const key = normalizeProductKey(rawName) || '__sin_descripcion__';
      let entry = map.get(key);
      if (!entry) {
        entry = {
          displayName: rawName,
          categoryId: exp.category_id,
          categoryName: exp.category_name,
          categoryColor: exp.category_color,
          subcategoryName: exp.subcategory_name,
          currentItems: [],
          previousItems: [],
        };
        map.set(key, entry);
      } else if (bucket === 'current') {
        // Priorizar el nombre/categoría más reciente del mes actual
        entry.displayName = rawName;
        entry.categoryId = exp.category_id;
        entry.categoryName = exp.category_name;
        entry.categoryColor = exp.category_color;
        entry.subcategoryName = exp.subcategory_name;
      }

      if (bucket === 'current') {
        entry.currentItems.push(exp);
      } else {
        entry.previousItems.push(exp);
      }
    };

    for (const exp of previousExpenses) addExpense(exp, 'previous');
    for (const exp of currentExpenses) addExpense(exp, 'current');

    return Array.from(map.entries()).map(([key, data]) => {
      const currentCount = data.currentItems.length;
      const previousCount = data.previousItems.length;
      const currentUsd = data.currentItems.reduce((sum, e) => sum + e.amount, 0);
      const previousUsd = data.previousItems.reduce((sum, e) => sum + e.amount, 0);
      const diffCount = currentCount - previousCount;
      const diffUsd = currentUsd - previousUsd;
      const diffPercent =
        previousUsd > 0 ? ((currentUsd - previousUsd) / previousUsd) * 100 : null;

      return {
        key,
        displayName: data.displayName,
        categoryId: data.categoryId,
        categoryName: data.categoryName,
        categoryColor: data.categoryColor,
        subcategoryName: data.subcategoryName,
        currentCount,
        previousCount,
        diffCount,
        currentUsd,
        previousUsd,
        diffUsd,
        diffPercent,
        currentAvgUsd: currentCount > 0 ? currentUsd / currentCount : 0,
        previousAvgUsd: previousCount > 0 ? previousUsd / previousCount : 0,
        currentItems: [...data.currentItems].sort((a, b) =>
          b.expense_date.localeCompare(a.expense_date)
        ),
        previousItems: [...data.previousItems].sort((a, b) =>
          b.expense_date.localeCompare(a.expense_date)
        ),
      };
    });
  }, [currentExpenses, previousExpenses]);

  // Filtrado y ordenamiento
  const filteredRows = useMemo(() => {
    let list = productRows;

    if (selectedCategoryId) {
      list = list.filter((r) => r.categoryId === selectedCategoryId);
    }

    if (frequencyFilter === 'min2') {
      list = list.filter((r) => r.currentCount >= 2);
    } else if (frequencyFilter === 'min3') {
      list = list.filter((r) => r.currentCount >= 3);
    } else if (frequencyFilter === 'increased') {
      list = list.filter((r) => r.diffCount > 0);
    } else if (frequencyFilter === 'new_only') {
      list = list.filter((r) => r.currentCount > 0 && r.previousCount === 0);
    } else if (frequencyFilter === 'stopped') {
      list = list.filter((r) => r.currentCount === 0 && r.previousCount > 0);
    }

    const q = normalizeProductKey(searchQuery);
    if (q) {
      list = list.filter((r) => {
        const name = normalizeProductKey(r.displayName);
        const cat = normalizeProductKey(r.categoryName);
        const sub = normalizeProductKey(r.subcategoryName || '');
        return name.includes(q) || cat.includes(q) || sub.includes(q);
      });
    }

    const sorted = [...list];
    switch (sortBy) {
      case 'count_asc':
        return sorted.sort(
          (a, b) => a.currentCount - b.currentCount || a.currentUsd - b.currentUsd
        );
      case 'prev_count_desc':
        return sorted.sort(
          (a, b) => b.previousCount - a.previousCount || b.previousUsd - a.previousUsd
        );
      case 'prev_count_asc':
        return sorted.sort(
          (a, b) => a.previousCount - b.previousCount || a.previousUsd - b.previousUsd
        );
      case 'usd_desc':
        return sorted.sort((a, b) => b.currentUsd - a.currentUsd || b.currentCount - a.currentCount);
      case 'count_diff_desc':
        return sorted.sort((a, b) => b.diffCount - a.diffCount || b.currentCount - a.currentCount);
      case 'count_diff_asc':
        return sorted.sort((a, b) => a.diffCount - b.diffCount || b.previousCount - a.previousCount);
      case 'usd_diff_desc':
        return sorted.sort((a, b) => Math.abs(b.diffUsd) - Math.abs(a.diffUsd));
      case 'alpha':
        return sorted.sort((a, b) =>
          a.displayName.localeCompare(b.displayName, 'es', { sensitivity: 'base' })
        );
      case 'count_desc':
      default:
        return sorted.sort(
          (a, b) => b.currentCount - a.currentCount || b.currentUsd - a.currentUsd
        );
    }
  }, [productRows, selectedCategoryId, frequencyFilter, searchQuery, sortBy]);

  // KPIs de la vista filtrada
  const summaryStats = useMemo(() => {
    const distinctCurrent = filteredRows.filter((r) => r.currentCount > 0).length;
    const distinctPrev = filteredRows.filter((r) => r.previousCount > 0).length;
    const totalCurrentPurchases = filteredRows.reduce((s, r) => s + r.currentCount, 0);
    const totalPrevPurchases = filteredRows.reduce((s, r) => s + r.previousCount, 0);
    const totalCurrentUsd = filteredRows.reduce((s, r) => s + r.currentUsd, 0);
    const totalPrevUsd = filteredRows.reduce((s, r) => s + r.previousUsd, 0);

    const mostBought = [...filteredRows]
      .filter((r) => r.currentCount > 0)
      .sort((a, b) => b.currentCount - a.currentCount || b.currentUsd - a.currentUsd)[0] || null;

    return {
      distinctCurrent,
      distinctPrev,
      totalCurrentPurchases,
      totalPrevPurchases,
      totalCurrentUsd,
      totalPrevUsd,
      mostBought,
    };
  }, [filteredRows]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 || selectedCategoryId !== '' || frequencyFilter !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategoryId('');
    setFrequencyFilter('all');
  };

  if (loading) {
    return (
      <div className="bg-surface-container-lowest rounded-xl border border-slate-100 p-12 text-center text-sm font-mono text-on-surface-variant">
        Cargando comparativa de productos ({formatMonthLabel(selectedMonth)} vs{' '}
        {formatMonthLabel(previousMonth)})...
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-error-container/50 border border-error/20 text-on-error-container px-4 py-3 rounded-xl text-sm">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. 3 KPI Cards de Frecuencia y Productos */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        {/* Card 1: Productos Distintos */}
        <div className="bg-surface-container-lowest p-4 sm:p-5 rounded-xl shadow-xs border border-slate-100 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs uppercase tracking-wider text-on-surface-variant font-semibold">
              Productos Distintos
            </span>
            <Package className="w-4 h-4 text-secondary shrink-0" />
          </div>
          <div className="mt-3 flex items-baseline gap-2.5 font-tabular">
            <span className="font-mono text-2xl sm:text-3xl font-bold text-on-surface">
              {summaryStats.distinctCurrent}
            </span>
            <span className="text-xs font-mono text-on-surface-variant">
              vs {summaryStats.distinctPrev} en {formatMonthLabel(previousMonth)}
            </span>
          </div>
          <p className="text-xs text-on-surface-variant mt-2">
            {hasActiveFilters
              ? 'Conteo según los filtros activos'
              : 'Conceptos únicos registrados en el mes'}
          </p>
        </div>

        {/* Card 2: Total de Compras (Veces) */}
        <div className="bg-surface-container-lowest p-4 sm:p-5 rounded-xl shadow-xs border border-slate-100 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs uppercase tracking-wider text-on-surface-variant font-semibold">
              Frecuencia de Compras
            </span>
            <Repeat className="w-4 h-4 text-secondary shrink-0" />
          </div>
          <div className="mt-3 flex items-baseline gap-2.5 font-tabular flex-wrap">
            <span className="font-mono text-2xl sm:text-3xl font-bold text-on-surface">
              {summaryStats.totalCurrentPurchases}{' '}
              <span className="text-sm font-normal text-on-surface-variant">veces</span>
            </span>
            <span className="text-xs font-mono text-on-surface-variant">
              vs {summaryStats.totalPrevPurchases} ant.
            </span>
          </div>
          <p className="text-xs font-mono text-on-surface-variant mt-2 font-tabular">
            Subtotal filtrado:{' '}
            <strong className="text-on-surface">
              {formatCurrency(summaryStats.totalCurrentUsd)}
            </strong>{' '}
            (ant: {formatCurrency(summaryStats.totalPrevUsd)})
          </p>
        </div>

        {/* Card 3: Producto Más Comprado */}
        <div className="bg-surface-container-lowest p-4 sm:p-5 rounded-xl shadow-xs border border-slate-100 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs uppercase tracking-wider text-on-surface-variant font-semibold">
              Más Repetido del Mes
            </span>
            <Award className="w-4 h-4 text-secondary shrink-0" />
          </div>
          {summaryStats.mostBought ? (
            <>
              <div className="mt-3 min-w-0">
                <p
                  className="text-lg font-bold text-on-surface truncate"
                  title={summaryStats.mostBought.displayName}
                >
                  {summaryStats.mostBought.displayName}
                </p>
                <div className="flex items-center gap-2 mt-1 flex-wrap font-mono text-xs font-tabular">
                  <span className="px-2 py-0.5 rounded-full bg-secondary-container/60 text-on-secondary-container font-bold">
                    {summaryStats.mostBought.currentCount}{' '}
                    {summaryStats.mostBought.currentCount === 1 ? 'vez' : 'veces'}
                  </span>
                  <span className="text-on-surface font-semibold">
                    {formatCurrency(summaryStats.mostBought.currentUsd)}
                  </span>
                  <span className="text-on-surface-variant">
                    (ant: {summaryStats.mostBought.previousCount}{' '}
                    {summaryStats.mostBought.previousCount === 1 ? 'vez' : 'veces'})
                  </span>
                </div>
              </div>
            </>
          ) : (
            <p className="text-xs text-on-surface-variant mt-3">
              Sin compras registradas con los filtros actuales.
            </p>
          )}
        </div>
      </div>

      {/* 2. Barra de Filtros y Ordenamiento por Producto */}
      <div className="bg-surface-container-lowest rounded-xl shadow-xs border border-slate-100 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-on-surface">
                Comparativa Específica por Producto
              </h2>
              <p className="text-xs text-on-surface-variant mt-0.5">
                Compara cuántas veces compraste cada producto en{' '}
                <strong className="text-on-surface capitalize">
                  {formatMonthLabel(selectedMonth)}
                </strong>{' '}
                frente a{' '}
                <strong className="text-on-surface capitalize">
                  {formatMonthLabel(previousMonth)}
                </strong>
                . Haz clic en un producto para ver cada compra individual.
              </p>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-low hover:bg-surface-container text-xs font-semibold text-on-surface transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-secondary" />
                Limpiar filtros
              </button>
            )}
          </div>

          {/* Controles de búsqueda, categoría, frecuencia y orden */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
            {/* Buscador por producto */}
            <div className="relative lg:col-span-4">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar producto (ej. Tomate, Agua, Pollo)..."
                className="w-full pl-9 pr-8 py-2 bg-surface-container-low hover:bg-surface-container/60 focus:bg-surface-container-lowest rounded-lg border border-transparent focus:border-secondary/30 text-xs sm:text-sm text-on-surface placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-secondary/20 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="p-1 text-slate-400 hover:text-on-surface absolute right-2 top-1/2 -translate-y-1/2 rounded cursor-pointer"
                  title="Limpiar búsqueda"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Filtro de Categoría */}
            <div className="lg:col-span-3">
              <select
                value={selectedCategoryId}
                onChange={(e) => setSelectedCategoryId(e.target.value)}
                className="w-full px-3 py-2 bg-surface-container-low rounded-lg border border-transparent focus:border-secondary/30 text-xs sm:text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary/20 cursor-pointer"
                aria-label="Filtrar por categoría"
              >
                <option value="">Todas las categorías</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Filtro de Frecuencia */}
            <div className="lg:col-span-2">
              <select
                value={frequencyFilter}
                onChange={(e) =>
                  setFrequencyFilter(
                    e.target.value as
                      | 'all'
                      | 'min2'
                      | 'min3'
                      | 'increased'
                      | 'new_only'
                      | 'stopped'
                  )
                }
                className="w-full px-3 py-2 bg-surface-container-low rounded-lg border border-transparent focus:border-secondary/30 text-xs sm:text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary/20 cursor-pointer"
                aria-label="Filtrar por frecuencia de compra"
              >
                <option value="all">Cualquier frecuencia</option>
                <option value="min2">Comprado 2+ veces</option>
                <option value="min3">Comprado 3+ veces</option>
                <option value="increased">Subió en compras</option>
                <option value="new_only">Solo nuevos este mes</option>
                <option value="stopped">No comprado este mes</option>
              </select>
            </div>

            {/* Selector de Orden */}
            <div className="lg:col-span-3 flex items-center gap-1.5 bg-surface-container-low px-3 py-2 rounded-lg">
              <ArrowUpDown className="w-3.5 h-3.5 text-on-surface-variant shrink-0" />
              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(
                    e.target.value as
                      | 'count_desc'
                      | 'count_asc'
                      | 'prev_count_desc'
                      | 'prev_count_asc'
                      | 'usd_desc'
                      | 'count_diff_desc'
                      | 'count_diff_asc'
                      | 'usd_diff_desc'
                      | 'alpha'
                  )
                }
                className="w-full bg-transparent text-xs sm:text-sm font-medium text-on-surface focus:outline-none cursor-pointer"
                aria-label="Ordenar productos"
              >
                <option value="count_desc">Más comprados (mes actual)</option>
                <option value="count_asc">Menos comprados (mes actual)</option>
                <option value="prev_count_desc">Más comprados (mes anterior)</option>
                <option value="prev_count_asc">Menos comprados (mes anterior)</option>
                <option value="usd_desc">Mayor gasto total ($)</option>
                <option value="count_diff_desc">Mayor aumento de veces</option>
                <option value="count_diff_asc">Mayor reducción de veces</option>
                <option value="usd_diff_desc">Mayor variación en monto</option>
                <option value="alpha">Nombre (A–Z)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Cabecera de la tabla ordenable (Desktop) */}
        {filteredRows.length > 0 && (
          <div className="hidden md:grid md:grid-cols-12 px-5 py-2.5 bg-surface-container-low/60 border-b border-slate-100 text-[10px] font-mono uppercase tracking-wider text-on-surface-variant font-semibold gap-2 select-none">
            <button
              type="button"
              onClick={() => setSortBy('alpha')}
              className={`col-span-4 flex items-center gap-1 text-left uppercase tracking-wider transition-colors cursor-pointer focus:outline-none ${
                sortBy === 'alpha'
                  ? 'text-secondary'
                  : 'hover:text-on-surface'
              }`}
              aria-label="Ordenar alfabéticamente por producto"
            >
              <span>Producto / Categoría</span>
              <span className="inline-block w-5 text-left">
                {sortBy === 'alpha' ? 'A–Z' : ''}
              </span>
            </button>
            <button
              type="button"
              onClick={() =>
                setSortBy((prev) => (prev === 'count_desc' ? 'count_asc' : 'count_desc'))
              }
              className={`col-span-2 flex items-center justify-center gap-1 uppercase tracking-wider transition-colors cursor-pointer focus:outline-none ${
                sortBy === 'count_desc' || sortBy === 'count_asc'
                  ? 'text-secondary'
                  : 'hover:text-on-surface'
              }`}
              aria-label={`Ordenar por veces comprado en ${formatMonthLabel(selectedMonth)}`}
            >
              <span>Veces ({formatMonthLabel(selectedMonth).slice(0, 3)})</span>
              <span className="inline-block w-3 text-center">
                {sortBy === 'count_desc' ? '↓' : sortBy === 'count_asc' ? '↑' : '↕'}
              </span>
            </button>
            <button
              type="button"
              onClick={() =>
                setSortBy((prev) =>
                  prev === 'prev_count_desc' ? 'prev_count_asc' : 'prev_count_desc'
                )
              }
              className={`col-span-2 flex items-center justify-center gap-1 uppercase tracking-wider transition-colors cursor-pointer focus:outline-none ${
                sortBy === 'prev_count_desc' || sortBy === 'prev_count_asc'
                  ? 'text-secondary'
                  : 'hover:text-on-surface'
              }`}
              aria-label={`Ordenar por veces comprado en ${formatMonthLabel(previousMonth)}`}
            >
              <span>Veces ({formatMonthLabel(previousMonth).slice(0, 3)})</span>
              <span className="inline-block w-3 text-center">
                {sortBy === 'prev_count_desc'
                  ? '↓'
                  : sortBy === 'prev_count_asc'
                    ? '↑'
                    : '↕'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setSortBy('usd_desc')}
              className={`col-span-2 flex items-center justify-end gap-1 text-right uppercase tracking-wider transition-colors cursor-pointer focus:outline-none ${
                sortBy === 'usd_desc'
                  ? 'text-secondary'
                  : 'hover:text-on-surface'
              }`}
              aria-label="Ordenar por mayor gasto total"
            >
              <span className="inline-block w-3 text-center">
                {sortBy === 'usd_desc' ? '↓' : ''}
              </span>
              <span>Total Actual vs Ant.</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setSortBy((prev) =>
                  prev === 'count_diff_desc' ? 'count_diff_asc' : 'count_diff_desc'
                )
              }
              className={`col-span-2 flex items-center justify-end gap-1 text-right uppercase tracking-wider transition-colors cursor-pointer focus:outline-none ${
                sortBy === 'count_diff_desc' || sortBy === 'count_diff_asc'
                  ? 'text-secondary'
                  : 'hover:text-on-surface'
              }`}
              aria-label="Ordenar por variación de veces comprado"
            >
              <span className="inline-block w-3 text-center">
                {sortBy === 'count_diff_desc'
                  ? '↓'
                  : sortBy === 'count_diff_asc'
                    ? '↑'
                    : ''}
              </span>
              <span>Variación</span>
            </button>
          </div>
        )}

        {/* Lista de Productos */}
        {filteredRows.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Package className="w-8 h-8 text-on-surface-variant mx-auto opacity-60" />
            <h3 className="text-sm font-bold text-on-surface">
              No se encontraron productos con estos filtros
            </h3>
            <p className="text-xs text-on-surface-variant">
              Prueba cambiando el nombre buscado, la categoría o el filtro de frecuencia.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100/80 [overflow-anchor:none]">
            {filteredRows.map((row) => {
              const isExpanded = expandedKey === row.key;
              return (
                <div key={row.key} className="transition-colors">
                  <button
                    type="button"
                    onClick={() => setExpandedKey(isExpanded ? null : row.key)}
                    className="w-full text-left px-4 sm:px-5 py-3.5 flex flex-col md:grid md:grid-cols-12 md:items-center gap-2.5 md:gap-2 hover:bg-surface-container-low/45 transition-colors cursor-pointer"
                  >
                    {/* Producto & Categoría */}
                    <div className="md:col-span-4 flex items-start gap-2.5 min-w-0">
                      <span className="mt-0.5 text-on-surface-variant shrink-0">
                        {isExpanded ? (
                          <ChevronDown className="w-4 h-4 text-secondary" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-on-surface truncate">
                          {row.displayName}
                        </p>
                        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                          <span
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold"
                            style={{
                              backgroundColor: `${row.categoryColor}18`,
                              color: row.categoryColor,
                            }}
                          >
                            <span
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: row.categoryColor }}
                            />
                            <span className="truncate max-w-28">{row.categoryName}</span>
                            {row.subcategoryName && (
                              <span className="opacity-80">· {row.subcategoryName}</span>
                            )}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Veces Mes Actual */}
                    <div className="md:col-span-2 flex items-center justify-between md:justify-center gap-2">
                      <span className="md:hidden text-xs text-on-surface-variant">
                        Este mes:
                      </span>
                      <div className="flex items-center gap-1.5 font-mono font-tabular">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            row.currentCount > 0
                              ? 'bg-secondary-container/60 text-on-secondary-container'
                              : 'bg-surface-container-low text-on-surface-variant'
                          }`}
                        >
                          {row.currentCount} {row.currentCount === 1 ? 'vez' : 'veces'}
                        </span>
                      </div>
                    </div>

                    {/* Veces Mes Anterior */}
                    <div className="md:col-span-2 flex items-center justify-between md:justify-center gap-2">
                      <span className="md:hidden text-xs text-on-surface-variant">
                        Mes anterior:
                      </span>
                      <span className="font-mono text-xs text-on-surface-variant font-tabular">
                        {row.previousCount} {row.previousCount === 1 ? 'vez' : 'veces'}
                      </span>
                    </div>

                    {/* Total USD Actual vs Anterior */}
                    <div className="md:col-span-2 flex items-center justify-between md:block md:text-right font-tabular">
                      <span className="md:hidden text-xs text-on-surface-variant">
                        Total gastado:
                      </span>
                      <div>
                        <span className="block text-sm font-mono font-bold text-on-surface">
                          {formatCurrency(row.currentUsd)}
                        </span>
                        <span className="block text-[11px] font-mono text-on-surface-variant">
                          Ant: {formatCurrency(row.previousUsd)}
                          {row.currentCount > 0
                            ? ` · Prom: ${formatCurrency(row.currentAvgUsd)}`
                            : ''}
                        </span>
                        {showSecondaryCurrency && currentBcvRate > 0 && row.currentUsd > 0 && (
                          <span className="block text-[10px] font-mono text-on-surface-variant/80">
                            {formatBolivares(row.currentUsd * currentBcvRate)}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Variación en Veces y Monto */}
                    <div className="md:col-span-2 flex items-center justify-between md:flex-col md:items-end gap-1 font-mono font-tabular">
                      <span className="md:hidden text-xs font-sans text-on-surface-variant">
                        Variación:
                      </span>
                      <div className="flex items-center gap-1.5">
                        {row.diffCount > 0 ? (
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-error-container/70 text-on-error-container text-[11px] font-bold">
                            <TrendingUp className="w-3 h-3" />+{row.diffCount}{' '}
                            {row.diffCount === 1 ? 'vez' : 'veces'}
                          </span>
                        ) : row.diffCount < 0 ? (
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-secondary-container/60 text-on-secondary-container text-[11px] font-bold">
                            <TrendingDown className="w-3 h-3" />
                            {row.diffCount}{' '}
                            {Math.abs(row.diffCount) === 1 ? 'vez' : 'veces'}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-surface-container-low text-on-surface-variant text-[11px] font-semibold">
                            <Minus className="w-3 h-3" />
                            Igual
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-[11px] font-semibold ${
                          row.diffUsd > 0.005
                            ? 'text-error'
                            : row.diffUsd < -0.005
                              ? 'text-secondary'
                              : 'text-on-surface-variant'
                        }`}
                      >
                        {row.diffUsd > 0.005 ? '+' : ''}
                        {formatCurrency(row.diffUsd)}
                        {row.diffPercent !== null
                          ? ` (${row.diffPercent > 0 ? '+' : ''}${row.diffPercent.toFixed(0)}%)`
                          : row.previousCount === 0
                            ? ' (Nuevo)'
                            : ''}
                      </span>
                    </div>
                  </button>

                  {/* Detalle desplegable de cada compra individual en ambos meses */}
                  {isExpanded && (
                    <div className="px-4 sm:px-6 py-4 bg-surface-container-low/55 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Compras Mes Actual */}
                      <div className="bg-surface-container-lowest rounded-xl p-3.5 border border-slate-100 space-y-2">
                        <div className="flex items-center justify-between text-xs font-mono">
                          <span className="font-bold text-secondary uppercase capitalize">
                            {formatMonthLabel(selectedMonth)} ({row.currentCount})
                          </span>
                          <span className="font-bold text-on-surface font-tabular">
                            {formatCurrency(row.currentUsd)}
                          </span>
                        </div>
                        {row.currentItems.length === 0 ? (
                          <p className="text-xs text-on-surface-variant italic py-2">
                            No compraste este producto en {formatMonthLabel(selectedMonth)}.
                          </p>
                        ) : (
                          <div className="divide-y divide-slate-100/80">
                            {row.currentItems.map((item) => (
                              <div
                                key={item.id}
                                className="py-1.5 flex items-center justify-between text-xs gap-2"
                              >
                                <span className="inline-flex items-center gap-1.5 font-mono text-on-surface-variant">
                                  <Calendar className="w-3 h-3 text-secondary" />
                                  {formatShortDate(item.expense_date)}
                                </span>
                                <span className="font-mono font-semibold text-on-surface font-tabular">
                                  {formatCurrency(item.amount)}
                                  {showSecondaryCurrency && item.amount_ves > 0
                                    ? ` · ${formatBolivares(item.amount_ves)}`
                                    : ''}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Compras Mes Anterior */}
                      <div className="bg-surface-container-lowest rounded-xl p-3.5 border border-slate-100 space-y-2">
                        <div className="flex items-center justify-between text-xs font-mono">
                          <span className="font-bold text-on-surface-variant uppercase capitalize">
                            {formatMonthLabel(previousMonth)} ({row.previousCount})
                          </span>
                          <span className="font-bold text-on-surface-variant font-tabular">
                            {formatCurrency(row.previousUsd)}
                          </span>
                        </div>
                        {row.previousItems.length === 0 ? (
                          <p className="text-xs text-on-surface-variant italic py-2">
                            No registraste este producto en {formatMonthLabel(previousMonth)}.
                          </p>
                        ) : (
                          <div className="divide-y divide-slate-100/80">
                            {row.previousItems.map((item) => (
                              <div
                                key={item.id}
                                className="py-1.5 flex items-center justify-between text-xs gap-2"
                              >
                                <span className="inline-flex items-center gap-1.5 font-mono text-on-surface-variant">
                                  <Calendar className="w-3 h-3 opacity-70" />
                                  {formatShortDate(item.expense_date)}
                                </span>
                                <span className="font-mono font-semibold text-on-surface-variant font-tabular">
                                  {formatCurrency(item.amount)}
                                  {showSecondaryCurrency && item.amount_ves > 0
                                    ? ` · ${formatBolivares(item.amount_ves)}`
                                    : ''}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
