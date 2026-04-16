/* eslint-disable react-hooks/set-state-in-effect */

import { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { PageHeader } from '../components/ui/PageHeader';
import { useAuth } from '../context/AuthContext';
import { createReservation } from '../services/reservations.service';
import { getAllServices } from '../services/services.service';
import { formatPrice } from '../utils/format';
import {
  canTakeTicket,
  getRemainingTickets,
  getServiceStatus,
  getStatusBadgeClasses,
} from '../utils/serviceStatus';
import type { ServiceItem, ServiceStatus } from '../types/models';

type StatusFilter = 'all' | ServiceStatus;

export default function ReservationsPage() {
  const navigate = useNavigate();
  const { appUser } = useAuth();

  const [services, setServices] = useState<ServiceItem[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [error, setError] = useState('');
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  useEffect(() => {
    async function loadServices() {
      try {
        const data = await getAllServices();
        setServices(data);
      } catch (loadError: unknown) {
        console.error(loadError);
      }
    }

    void loadServices();
  }, []);

  const visibleServices = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return services
      .filter((item) => {
        if (!appUser) {
          return true;
        }

        if (appUser.role === 'staff') {
          return item.ownerId !== appUser.uid;
        }

        return true;
      })
      .filter((item) => {
        const status = getServiceStatus(item.scheduledAt, item.durationMinutes);

        if (statusFilter === 'all') {
          return true;
        }

        return status === statusFilter;
      })
      .filter((item) => {
        if (!normalizedSearch) {
          return true;
        }

        return (
          item.name.toLowerCase().includes(normalizedSearch) ||
          item.description.toLowerCase().includes(normalizedSearch) ||
          item.ownerEmail.toLowerCase().includes(normalizedSearch) ||
          item.scheduledAt.toLowerCase().includes(normalizedSearch)
        );
      });
  }, [services, search, statusFilter, appUser]);

  if (!appUser) {
    return <Navigate to="/" replace />;
  }

  async function handleTakeTicket(service: ServiceItem) {
    setError('');
    setSubmittingId(service.id);

    try {
      await createReservation(
        {
          userId: appUser.uid,
          userEmail: appUser.email,
          serviceId: service.id,
          serviceName: service.name,
          slot: service.scheduledAt,
        },
        {
          userId: appUser.uid,
          userEmail: appUser.email,
        },
      );

      const updatedServices = await getAllServices();
      setServices(updatedServices);

      navigate('/app/my-reservations');
    } catch (submitError: unknown) {
      console.error(submitError);
      setError(
        'Неуспешно взимане на билет. Възможно е вече да имаш билет за тази услуга, услугата да е започнала, да е приключила или да няма свободни места.',
      );
    } finally {
      setSubmittingId(null);
    }
  }

  return (
    <div>
      <PageHeader
        title="New Reservations"
        subtitle="Преглед на всички услуги и взимане на билет."
      />

      <div className="mb-6 grid gap-4 rounded-2xl bg-white p-4 shadow-sm md:grid-cols-2">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Търси по услуга, описание, профил или час..."
          className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
        />

        <select
          value={statusFilter}
          onChange={(event) =>
            setStatusFilter(event.target.value as StatusFilter)
          }
          className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
        >
          <option value="all">Всички статуси</option>
          <option value="Waiting">Waiting</option>
          <option value="In Progress">In Progress</option>
          <option value="Done">Done</option>
        </select>
      </div>

      {error ? (
        <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-600 shadow-sm">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4">
        {visibleServices.map((item) => {
          const status = getServiceStatus(item.scheduledAt, item.durationMinutes);
          const statusClasses = getStatusBadgeClasses(status);
          const remainingTickets = getRemainingTickets(
            item.ticketLimit,
            item.ticketsTaken,
          );
          const availableForBooking = canTakeTicket(
            item.scheduledAt,
            item.durationMinutes,
            item.ticketLimit,
            item.ticketsTaken,
          );

          const canTake = availableForBooking;

          return (
            <div key={item.id} className="rounded-2xl bg-white p-6 shadow-sm">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-xl font-semibold text-slate-900">
                      {item.name}
                    </h2>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClasses}`}
                    >
                      {status}
                    </span>
                  </div>

                  <p className="mt-2 text-slate-600">{item.description}</p>

                  <div className="mt-3 flex flex-col gap-2 text-sm text-slate-500">
                    <span>Създадена от: {item.ownerEmail}</span>
                    <span>Час: {item.scheduledAt}</span>
                    <span>Продължителност: {item.durationMinutes} мин.</span>
                    <span>Цена: {formatPrice(item.price)}</span>
                    <span>
                      Билети: {item.ticketsTaken} / {item.ticketLimit}
                    </span>
                    <span>Оставащи билети: {remainingTickets}</span>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    disabled={!canTake || submittingId === item.id}
                    onClick={() => {
                      void handleTakeTicket(item);
                    }}
                    className="rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submittingId === item.id ? 'Зареждане...' : 'Вземи билет'}
                  </button>

                  {!availableForBooking ? (
                    <p className="max-w-xs text-xs text-slate-500">
                      Билет не може да се вземе, ако услугата е започнала,
                      приключила или няма свободни места.
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {visibleServices.length === 0 ? (
        <div className="mt-6 rounded-2xl bg-white p-6 text-sm text-slate-500 shadow-sm">
          Няма намерени услуги по зададените критерии.
        </div>
      ) : null}
    </div>
  );
}