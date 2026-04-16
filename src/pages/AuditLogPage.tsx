import { useEffect, useMemo, useState } from 'react';
import { PageHeader } from '../components/ui/PageHeader';
import { getAuditLogs } from '../services/reservations.service';
import type { AuditLog } from '../types/models';

export default function AuditLogPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadLogs() {
      try {
        setLoading(true);
        setError('');

        const data = await getAuditLogs();
        setLogs(data);
      } catch (loadError) {
        console.error(loadError);
        setError('Възникна проблем при зареждане на audit log.');
      } finally {
        setLoading(false);
      }
    }

    void loadLogs();
  }, []);

  const filteredLogs = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    if (!normalizedSearch) {
      return logs;
    }

    return logs.filter((log) => {
      return (
        log.userEmail.toLowerCase().includes(normalizedSearch) ||
        log.action.toLowerCase().includes(normalizedSearch) ||
        log.entity.toLowerCase().includes(normalizedSearch) ||
        log.entityId.toLowerCase().includes(normalizedSearch) ||
        log.timestamp.toLowerCase().includes(normalizedSearch)
      );
    });
  }, [logs, search]);

  return (
    <div>
      <PageHeader
        title="Audit Log"
        subtitle="История на действията в системата."
      />

      <div className="mb-6 rounded-2xl bg-white p-4 shadow-sm">
        <input
          type="text"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Търси по user, action, entity или дата..."
          className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500"
        />
      </div>

      {loading ? (
        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <p className="text-slate-600">Зареждане...</p>
        </div>
      ) : null}

      {!loading && error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 shadow-sm">
          <p className="text-red-600">{error}</p>
        </div>
      ) : null}

      {!loading && !error && filteredLogs.length === 0 ? (
        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <p className="text-slate-600">Няма намерени записи.</p>
        </div>
      ) : null}

      {!loading && !error && filteredLogs.length > 0 ? (
        <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse">
              <thead className="bg-slate-100 text-left text-sm text-slate-700">
                <tr>
                  <th className="px-4 py-3 font-semibold">User</th>
                  <th className="px-4 py-3 font-semibold">Action</th>
                  <th className="px-4 py-3 font-semibold">Entity</th>
                  <th className="px-4 py-3 font-semibold">Entity ID</th>
                  <th className="px-4 py-3 font-semibold">Timestamp</th>
                </tr>
              </thead>

              <tbody>
                {filteredLogs.map((log) => (
                  <tr
                    key={log.id}
                    className="border-t border-slate-200 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <td className="px-4 py-3">{log.userEmail}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3">{log.entity}</td>
                    <td className="px-4 py-3 break-all text-slate-500">
                      {log.entityId}
                    </td>
                    <td className="px-4 py-3 text-slate-500">{log.timestamp}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}