import React from 'react';

// ← CORRECTION : Ajouter le générique <T> à Column
interface Column<T> {
  key: keyof T | string;
  header: string;
  render?: (item: T) => React.ReactNode;
  className?: string;
}

// ← CORRECTION : Ajouter le générique <T> à DataTableProps
interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyExtractor: (item: T) => string;
  onRowClick?: (item: T) => void;
  emptyMessage?: string;
}

// ← CORRECTION : Ajouter le générique <T> au composant
export function DataTable<T>({
  columns,
  data,
  keyExtractor,
  onRowClick,
  emptyMessage = 'No data found.',
}: DataTableProps<T>) {
  if (data.length === 0) {
    return (
      <div className="rounded-xl border border-navy-100 bg-white p-12 text-center">
        <p className="text-navy-400">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-navy-100 bg-white">
      <table className="w-full">
        <thead>
          <tr className="border-b border-navy-100 bg-navy-50/50">
            {columns.map((col) => (
              <th
                key={String(col.key)}
                className={`px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-navy-500 ${col.className ?? ''}`}
                scope="col"
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-navy-50">
          {data.map((item) => (
            <tr
              key={keyExtractor(item)}
              onClick={() => onRowClick?.(item)}
              className={`
                transition-colors duration-150
                ${onRowClick ? 'cursor-pointer hover:bg-teal-50/30' : ''}
              `}
            >
              {columns.map((col) => (
                <td
                  key={String(col.key)}
                  className={`px-5 py-3.5 text-sm text-navy-700 ${col.className ?? ''}`}
                >
                  {col.render
                    ? col.render(item)
                    : String((item as Record<string, unknown>)[col.key as string] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}