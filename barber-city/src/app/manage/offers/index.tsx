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
    <Screen back title="Offres" action={<Button title="Ajouter" icon={Plus} compact onPress={() => router.push('/manage/offers/new')} />}>
      <Load query={offers}>
        {(list) => list.length ? list.map((o) => {
          const state = !o.active ? 'En pause' : o.ends_on && o.ends_on < now ? 'Terminée' : o.starts_on > now ? `Débute le ${formatDay(o.starts_on)}` : o.ends_on ? `Active jusqu’au ${formatDay(o.ends_on)}` : 'Active';
          return <Row key={o.id} title={o.title} sub={`${o.code}. ${state}`} right={o.kind === 'percent' ? `${o.value} %` : formatMoney(o.value, currency)} onPress={() => router.push(`/manage/offers/${o.id}`)} />;
        }) : <Empty title="Aucune offre pour l’instant" body="Créez un code que vos clients utilisent en réservant." action="Ajouter une offre" onAction={() => router.push('/manage/offers/new')} />}
      </Load>
    </Screen>
  );
}
