import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Plus } from 'lucide-react-native';

import { Empty, Load, Row } from '@/components/bits';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { promotionsQuery, useShop } from '@/lib/api';
import { formatMoney } from '@/lib/money';
import { formatDay, today } from '@/lib/time';

export default function Offers() {
  const { tz, currency } = useShop();
  const offers = useQuery(promotionsQuery);
  const now = today(tz);
  return (
    <Screen back title="Offers" action={<Button title="Add" icon={Plus} compact onPress={() => router.push('/manage/offers/new')} />}>
      <Load query={offers}>
        {(list) => list.length ? list.map((o) => {
          const state = !o.active ? 'Paused' : o.ends_on && o.ends_on < now ? 'Ended' : o.starts_on > now ? `Starts ${formatDay(o.starts_on)}` : o.ends_on ? `Runs until ${formatDay(o.ends_on)}` : 'Running';
          return <Row key={o.id} title={o.title} sub={`${o.code}. ${state}`} right={o.kind === 'percent' ? `${o.value}%` : formatMoney(o.value, currency)} onPress={() => router.push(`/manage/offers/${o.id}`)} />;
        }) : <Empty title="No offers yet" body="Create a code customers can use when they book." action="Add an offer" onAction={() => router.push('/manage/offers/new')} />}
      </Load>
    </Screen>
  );
}
