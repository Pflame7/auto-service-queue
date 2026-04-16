import { useEffect, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { PageHeader } from '../components/ui/PageHeader';
import { useAuth } from '../context/AuthContext';
import { getReservationById } from '../services/reservations.service';
import { getServiceById } from '../services/services.service';
import { getServiceStatus } from '../utils/serviceStatus';
import type { Reservation, ServiceStatus } from '../types/models';

interface ReservationDetailsState {
  reservation: Reservation;
  computedStatus: ServiceStatus;
}

export default function ReservationDetailsPage() {
  const { id } = useParams();
  const { appUser } = useAuth();

  const [data, setData] = useState<ReservationDetailsState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadReservation() {
      if (!id) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError('');

        const reservation = await getReservationById(id);

        if (!reservation) {
          setData(null);
          return;
        }

        const service = await getServiceById(reservation.serviceId);

        const computedStatus: ServiceStatus = service
          ? getServiceStatus(service.scheduledAt, service.durationMinutes)
          : 'Waiting';

        setData({
          reservation,
          computedStatus,
        });
      } catch (loadError: unknown) {
        console.error(loadError);
        setError('Възникна проблем при зареждане на детайлите.');
      } finally {
        setLoading(false);
      }
    }

    void loadReservation();
  }, [id]);

  if (!appUser) {
    return <Navigate to="/" replace />;
  }

  if (loading) {
    return (
      <div>
        <PageHeader title="Reservation Details" />
        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <p className="text-slate-600">Зареждане...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <PageHeader title="Reservation Details" />
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 shadow-sm">
          <p className="text-red-600">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div>
        <PageHeader title="Reservation Details" />
        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <p className="text-slate-600">Няма намерена резервация.</p>
        </div>
      </div>
    );
  }

  const { reservation, computedStatus } = data;

  return (
    <div>
      <PageHeader
        title="Reservation Details"
        subtitle="Пълна информация за избрания билет."
      />

      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <div className="grid gap-4 md:grid-cols-2">
          <p>
            <strong>Услуга:</strong> {reservation.serviceName}
          </p>
          <p>
            <strong>Дата и час:</strong> {reservation.slot}
          </p>
          <p>
            <strong>Статус:</strong> {computedStatus}
          </p>
          <p>
            <strong>Ticket:</strong> {reservation.ticketNumber}
          </p>
          <p>
            <strong>User email:</strong> {reservation.userEmail}
          </p>
          <p>
            <strong>Created at:</strong> {reservation.createdAt}
          </p>
        </div>
      </div>
    </div>
  );
}