import { useInfiniteQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useDeferredValue, useState } from 'react';
import { FlatList } from 'react-native';

import { Avatar, Empty, Load, Row } from '@/components/bits';
import { Input } from '@/components/fields';
import { Screen, TAB_BAR_SPACE } from '@/components/Screen';
import { T } from '@/components/Text';
import { customersQuery, useShop } from '@/lib/api';
import { formatMoney } from '@/lib/money';
import { ROLES } from '@/lib/labels';
import { useDebounced } from '@/lib/use-debounced';
import { space } from '@/theme';

export default function Customers() {
  const { currency } = useShop();
  const [text, setText] = useState('');
  const search = useDeferredValue(useDebounced(text.trim(), 250));
  const list = useInfiniteQuery(customersQuery(search));
  return (
    <Screen tabs wide scroll={false} title="Clients">
      <Input label="Rechercher" value={text} onChangeText={setText} placeholder="Nom, e-mail ou téléphone" autoCapitalize="none" autoCorrect={false} returnKeyType="search" />
      <Load query={list}>
        {(rows) => (
          <FlatList data={rows} keyExtractor={(c) => c.id} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE + space.xxl }} onEndReachedThreshold={0.5}
            onEndReached={() => { if (list.hasNextPage && !list.isFetchingNextPage) void list.fetchNextPage(); }}
            onRefresh={() => void list.refetch()} refreshing={list.isRefetching && !list.isPlaceholderData}
            ListEmptyComponent={<Empty title={search ? 'Personne à ce nom' : 'Aucun client pour l’instant'} body={search ? 'Essayez une partie de l’e-mail ou du téléphone.' : 'Les clients apparaissent ici dès qu’ils créent un compte.'} />}
            renderItem={({ item: c }) => (
              <Row left={<Avatar name={c.full_name} size={44} />} title={c.full_name || c.email} onPress={() => router.push(`/manage/customer/${c.id}`)}
                sub={c.role === 'customer' ? `${c.visits} visite${c.visits > 1 ? 's' : ''}${c.no_shows ? `, ${c.no_shows} absence${c.no_shows > 1 ? 's' : ''}` : ''}` : ROLES[c.role]}
                right={<T v="label">{formatMoney(c.spent_cents, currency)}</T>} />
            )} />
        )}
      </Load>
    </Screen>
  );
}
