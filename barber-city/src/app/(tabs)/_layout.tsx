import { Tabs } from 'expo-router/js-tabs';
import { CalendarDays, House, Scissors, UserRound } from 'lucide-react-native';

import { TabBar } from '@/components/TabBar';
import { color } from '@/theme';

const ITEMS = {
  home: { title: 'Home', icon: House },
  services: { title: 'Services', icon: Scissors },
  bookings: { title: 'Bookings', icon: CalendarDays },
  profile: { title: 'Profile', icon: UserRound },
};

export default function CustomerTabs() {
  return (
    <Tabs tabBar={(props) => <TabBar {...props} items={ITEMS} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: color.ink } }}>
      {Object.entries(ITEMS).map(([name, { title }]) => <Tabs.Screen key={name} name={name} options={{ title }} />)}
    </Tabs>
  );
}
