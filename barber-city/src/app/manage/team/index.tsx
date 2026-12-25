import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Plus } from 'lucide-react-native';

import { Avatar, Empty, Load, Row } from '@/components/bits';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { barbersQuery } from '@/lib/api';

export default function Team() {
  const barbers = useQuery(barbersQuery);
  return (
    <Screen back title="Équipe" action={<Button title="Ajouter" icon={Plus} compact onPress={() => router.push('/manage/team/new')} />}>
      <Load query={barbers}>
        {(list) => list.length ? list.map((b) => (
          <Row key={b.id} left={<Avatar name={b.name} photo={b.photo_url} size={52} />} title={b.name} onPress={() => router.push(`/manage/team/${b.id}`)}
            sub={b.active ? `${b.title || 'Barbier'}. ${b.serviceIds.length} prestation${b.serviceIds.length > 1 ? 's' : ''}` : 'Ne prend pas de rendez-vous'} />
        )) : <Empty title="Aucun barbier pour l’instant" body="Ajoutez votre équipe, ses horaires et ses prestations." action="Ajouter un barbier" onAction={() => router.push('/manage/team/new')} />}
      </Load>
    </Screen>
  );
}
