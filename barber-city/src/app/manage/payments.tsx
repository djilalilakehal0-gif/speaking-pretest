import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AgendaRow } from '@/components/AgendaRow';
import { Chip, Empty, Load, Row, Segmented, Wrap } from '@/components/bits';
import { PeriodPicker, usePeriod } from '@/components/PeriodPicker';
import { Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { ledgerQuery, unpaidQuery, useShop, whoIs } from '@/lib/api';
import { METHODS } from '@/lib/labels';
import { formatMoney } from '@/lib/money';
import { formatWhen } from '@/lib/time';
import type { PaymentMethod } from '@/lib/types';
import { space } from '@/theme';

export default function Payments() {
  const params = useLocalSearchParams<{ tab?: 'owed' }>();
  const [tab, setTab] = useState<'in' | 'owed'>(params.tab === 'owed' ? 'owed' : 'in');
  return (
    <Screen back title="Paiements">
      <Segmented label="Afficher" value={tab} onChange={setTab} options={[{ value: 'in', label: 'Encaissés' }, { value: 'owed', label: 'Restant dû' }]} />
      <View style={{ height: space.lg }} />
      {tab === 'in' ? <Received /> : <Owed />}
    </Screen>
  );
}

function Received() {
  const { tz, currency } = useShop();
  const [period, setPeriod] = usePeriod(tz, 'day');
  const [method, setMethod] = useState<PaymentMethod | null>(null);
  const ledger = useQuery(ledgerQuery(period.from, period.to, tz));
  return (
    <>
      <PeriodPicker value={period} onChange={setPeriod} tz={tz} />
      <Wrap style={{ marginBottom: space.xl }}>
        <Chip label="Tous" on={!method} onPress={() => setMethod(null)} />
        {(Object.keys(METHODS) as PaymentMethod[]).map((m) => <Chip key={m} label={METHODS[m]} on={m === method} onPress={() => setMethod(m)} />)}
      </Wrap>
      <Load query={ledger}>
        {(all) => {
          const rows = method ? all.filter((p) => p.method === method) : all;
          if (!rows.length) return <Empty title="Aucun paiement ici" body="Les paiements s’enregistrent depuis un rendez-vous." />;
          return (
            <View style={{ opacity: ledger.isPlaceholderData ? 0.5 : 1 }}>
              <T v="title" c="gold">{formatMoney(rows.reduce((n, p) => n + p.amount_cents, 0), currency)}</T>
              {rows.map((p) => (
                <Row key={p.id} title={p.appointment ? whoIs(p.appointment) : 'Rendez-vous'} right={formatMoney(p.amount_cents, currency)} onPress={() => router.push(`/manage/booking/${p.appointment_id}`)}
                  sub={`${p.amount_cents < 0 ? 'Remboursement. ' : ''}${METHODS[p.method]}, ${formatWhen(p.paid_at, tz)}`} />
              ))}
            </View>
          );
        }}
      </Load>
    </>
  );
}

function Owed() {
  const { currency } = useShop();
  const unpaid = useQuery(unpaidQuery);
  return (
    <Load query={unpaid}>
      {(rows) => rows.length ? (
        <>
          <T v="title" c="gold">{formatMoney(rows.reduce((n, a) => n + a.total_cents - a.paid_cents, 0), currency)}</T>
          {rows.map((a) => <AgendaRow key={a.id} a={a} owed />)}
        </>
      ) : <Empty title="Tout est réglé" body="Toutes les visites terminées ont été payées." />}
    </Load>
  );
}
