/* eslint-disable react-hooks/set-state-in-effect */

import { useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { PageHeader } from '../components/ui/PageHeader';
import { useAuth } from '../context/AuthContext';
import {
  createService,
  deleteService,
  getAllServices,
  getServicesByOwner,
  updateService,
} from '../services/services.service';
import { getServiceAssignableUsers } from '../services/users';
import { formatPrice } from '../utils/format';
import {
  canTakeTicket,
  getRemainingTickets,
  getServiceStatus,
  getStatusBadgeClasses,
} from '../utils/serviceStatus';
import type { AppUser, ServiceItem, ServicePayload } from '../types/models';

const initialForm: ServicePayload = {
  name: '',
  description: '',
  durationMinutes: 60,
  price: 0,
  scheduledAt: '',
  ticketLimit: 1,
};

export default function ServicesPage() {
  const { appUser } = useAuth();

  const [services, setServices] = useState<ServiceItem[]>([]);
  const [assignableUsers, setAssignableUsers] = useState<AppUser[]>([]);
  const [selectedOwnerId, setSelectedOwnerId] = useState('');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState<ServicePayload>(initialForm);
  const [editingId, setEditingId] = useState<string | null>(null);

  const canAccess = appUser?.role === 'staff' || appUser?.role === 'admin';
  const isAdmin = appUser?.role === 'admin';

  async function loadServices() {
    if (!appUser) {
      return;
    }

    try {
      if (appUser.role === 'admin') {
        const data = await getAllServices();
        setServices(data);
        return;
      }

      const data = await getServicesByOwner(appUser.uid);
      setServices(data);
    } catch (error: unknown) {
      console.error(error);
    }
  }

  async function loadAssignableUsers() {
    if (!isAdmin) {
      return;
    }

    try {
      const data = await getServiceAssignableUsers();
      setAssignableUsers(data);

      if (!selectedOwnerId && data.length > 0) {
        setSelectedOwnerId(data[0].uid);
      }
    } catch (error: unknown) {
      console.error(error);
    }
  }

  useEffect(() => {
    void loadServices();
  }, [appUser]);

  useEffect(() => {
    void loadAssignableUsers();
  }, [isAdmin]);

  const filteredServices = useMemo(() => {
    return services.filter((item) =>
      item.name.toLowerCase().includes(search.trim().toLowerCase()),
    );
  }, [services, search]);

  if (!canAccess) {
    return <Navigate to="/app/home" replace />;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!appUser) {
      return;
    }

    const actor = {
      userId: appUser.uid,
      userEmail: appUser.email,
    };

    try {
      if (editingId) {
        await updateService(editingId, form, actor);
      } else {
        const selectedOwner = assignableUsers.find(
          (user) => user.uid === selectedOwnerId,
        );

        await createService(
          form,
          actor,
          isAdmin && selectedOwner
            ? {
                ownerId: selectedOwner.uid,
                ownerEmail: selectedOwner.email,
              }
            : undefined,
        );
      }

      setForm(initialForm);
      setEditingId(null);
      await loadServices();
    } catch (error: unknown) {
      console.error(error);
    }
  }

  return (
    <div>
      <PageHeader
        title="Services"
        subtitle="Управление на услуги, часове и билети."
      />

        <form
            onSubmit={handleSubmit}
            className="mb-6 grid gap-4 rounded-2xl bg-white p-6 shadow-sm md:grid-cols-2"
            >
            {isAdmin ? (
                <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-medium text-slate-700">
                    Профил, за който се създава услугата
                </label>
                <select
                    value={selectedOwnerId}
                    onChange={(event) => setSelectedOwnerId(event.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                >
                    {assignableUsers.map((user) => (
                    <option key={user.uid} value={user.uid}>
                        {user.email} ({user.role})
                    </option>
                    ))}
                </select>
                </div>
            ) : null}

            <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                Име на услугата
                </label>
                <input
                value={form.name}
                onChange={(event) =>
                    setForm((current) => ({ ...current, name: event.target.value }))
                }
                placeholder="Пример: Смяна на масло"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                />
            </div>

            <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                Описание
                </label>
                <input
                value={form.description}
                onChange={(event) =>
                    setForm((current) => ({
                    ...current,
                    description: event.target.value,
                    }))
                }
                placeholder="Кратко описание на услугата"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                />
            </div>

            <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                Продължителност (в минути)
                </label>
                <input
                value={form.durationMinutes}
                onChange={(event) =>
                    setForm((current) => ({
                    ...current,
                    durationMinutes: Number(event.target.value),
                    }))
                }
                type="number"
                min="1"
                placeholder="Пример: 60"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                />
            </div>

            <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                Цена
                </label>
                <input
                value={form.price}
                onChange={(event) =>
                    setForm((current) => ({
                    ...current,
                    price: Number(event.target.value),
                    }))
                }
                type="number"
                min="0"
                placeholder="Пример: 35"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                />
            </div>

            <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                Дата и час на услугата
                </label>
                <input
                value={form.scheduledAt}
                onChange={(event) =>
                    setForm((current) => ({
                    ...current,
                    scheduledAt: event.target.value,
                    }))
                }
                type="datetime-local"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                />
            </div>

            <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                Брой билети
                </label>
                <input
                value={form.ticketLimit}
                onChange={(event) =>
                    setForm((current) => ({
                    ...current,
                    ticketLimit: Number(event.target.value),
                    }))
                }
                type="number"
                min="1"
                placeholder="Пример: 4"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                />
            </div>

            <div className="flex gap-3 md:col-span-2">
                <button
                type="submit"
                className="rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700"
                >
                {editingId ? 'Запази промените' : 'Добави услуга'}
                </button>

                {editingId ? (
                <button
                    type="button"
                    onClick={() => {
                    setEditingId(null);
                    setForm(initialForm);
                    }}
                    className="rounded-xl bg-slate-200 px-4 py-3 font-semibold text-slate-800 hover:bg-slate-300"
                >
                    Отказ
                </button>
                ) : null}
            </div>
        </form>

      <div className="mb-6 rounded-2xl bg-white p-4 shadow-sm">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Търси услуга..."
          className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
        />
      </div>

      <div className="grid gap-4">
        {filteredServices.map((item) => {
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
                    <span>Профил: {item.ownerEmail}</span>
                    <span>Час: {item.scheduledAt}</span>
                    <span>Продължителност: {item.durationMinutes} мин.</span>
                    <span>Цена: {formatPrice(item.price)}</span>
                    <span>
                      Билети: {item.ticketsTaken} / {item.ticketLimit}
                    </span>
                    <span>Оставащи билети: {remainingTickets}</span>
                    <span>
                      Вземане на билет:{' '}
                      {availableForBooking ? 'Разрешено' : 'Забранено'}
                    </span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(item.id);
                      setForm({
                        name: item.name,
                        description: item.description,
                        durationMinutes: item.durationMinutes,
                        price: item.price,
                        scheduledAt: item.scheduledAt.slice(0, 16),
                        ticketLimit: item.ticketLimit,
                      });
                    }}
                    className="rounded-lg bg-amber-500 px-4 py-2 text-white hover:bg-amber-600"
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      if (!appUser) {
                        return;
                      }

                      try {
                        await deleteService(item.id, {
                          userId: appUser.uid,
                          userEmail: appUser.email,
                        });
                        await loadServices();
                      } catch (error: unknown) {
                        console.error(error);
                      }
                    }}
                    className="rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}