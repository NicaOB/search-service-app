export function LinkedPageFailurePolicy({ value, onChange }: {
  value?: 'FAILED' | 'COMPLETED';
  onChange?: (value: 'FAILED' | 'COMPLETED') => void;
}) {
  return (
    <div className="mt-5 border-t border-slate-100 dark:border-slate-700 pt-5">
      <label htmlFor="linkedPageFailurePolicy" className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">Ante errores en páginas enlazadas</label>
      <select id="linkedPageFailurePolicy" name="linkedPageFailurePolicy" required
        {...(value ? { value, onChange: (event: React.ChangeEvent<HTMLSelectElement>) => onChange?.(event.target.value as 'FAILED' | 'COMPLETED') } : { defaultValue: '' })}
        aria-describedby="linked-page-policy-help"
        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500">
        <option value="" disabled>Seleccioná qué hacer si falla una página enlazada</option>
        <option value="FAILED">Marcar como Fallido y conservar la publicación anterior</option>
        <option value="COMPLETED">Marcar como Completado y publicar los resultados disponibles</option>
      </select>
      <p id="linked-page-policy-help" className="mt-2 text-sm text-slate-500 dark:text-slate-400">Se continúa con las otras páginas y se registra cada error. Al publicar resultados parciales se reemplazan los documentos anteriores, incluidos los de páginas que fallaron. Si falla la raíz, la corrida siempre es fallida.</p>
    </div>
  );
}
