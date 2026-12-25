import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Plus } from 'lucide-react-native';

import { Load, Row, Section } from '@/components/bits';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { servicesQuery, useShop } from '@/lib/api';
import { CATEGORIES } from '@/lib/labels';
import { formatMoney } from '@/lib/money';
import { formatDuration } from '@/lib/time';
import type { Category } from '@/lib/types';

export default function ManageServices() {
  const { currency } = useShop();
  const services = useQuery(servicesQuery);
  return (
    <Screen back title="Prestations" action={<Button title="Ajouter" icon={Plus} compact onPress={() => router.push('/manage/services/new')} />}>
      <Load query={services}>
        {(all) => (Object.keys(CATEGORIES) as Category[]).map((c) => (
          <Section key={c} title={CATEGORIES[c]} style={c === 'men' && { marginTop: 0 }}>
            {all.some((v) => v.category === c) ? all.filter((v) => v.category === c).map((v) => (
              <Row key={v.id} title={v.name} sub={`${formatDuration(v.duration_minutes)}${v.active ? '' : ', masquée aux clients'}`} right={formatMoney(v.price_cents, currency)} onPress={() => router.push(`/manage/services/${v.id}`)} />
            )) : <T c="muted">Rien ici pour l’instant.</T>}
          </Section>
        ))}
      </Load>
    </Screen>
  );
}
