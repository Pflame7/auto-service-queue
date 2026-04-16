import { PageHeader } from '../components/ui/PageHeader';

export default function HomePage() {
  return (
    <div>
      <PageHeader
        title="Auto Service Queue"
        subtitle="Система за записване на услуги в авто сервиз с роли, резервации и статуси."
      />

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">1. Услуги</h2>
          <p className="mt-2 text-sm text-slate-600">
            Клиентът разглежда наличните услуги като диагностика, смяна на масло и други.
          </p>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">2. Резервации</h2>
          <p className="mt-2 text-sm text-slate-600">
            Потребителят избира услуга и свободен слот, след което системата създава ticket.
          </p>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">3. Управление</h2>
          <p className="mt-2 text-sm text-slate-600">
            Служителят управлява услугите и променя статуса на резервациите.
          </p>
        </div>
      </div>
    </div>
  );
}