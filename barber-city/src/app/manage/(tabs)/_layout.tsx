import { Tabs } from 'expo-router/js-tabs';
import { CalendarDays, ChartNoAxesColumn, LayoutDashboard, Menu, UsersRound } from 'lucide-react-native';

import { TabBar, type TabItem } from '@/components/TabBar';
import { useSession } from '@/lib/session';
import { color } from '@/theme';

const ALL: Record<string, TabItem> = {
  index: { title: 'Aujourd’hui', icon: LayoutDashboard },
  calendar: { title: 'Agenda', icon: CalendarDays },
  reports: { title: 'Rapports', icon: ChartNoAxesColumn },
  customers: { title: 'Clients', icon: UsersRound },
  more: { title: 'Plus', icon: Menu },
};
const BARBER = { calendar: ALL.calendar, more: ALL.more };

export default function ManageTabs() {
  const { isAdmin } = useSession();
  return (
    <Tabs tabBar={(props) => <TabBar {...props} items={isAdmin ? ALL : BARBER} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: color.ink } }}>
      <Tabs.Protected guard={isAdmin}>
        <Tabs.Screen name="index" options={{ title: 'Aujourd’hui' }} />
      </Tabs.Protected>
      <Tabs.Screen name="calendar" options={{ title: 'Agenda' }} />
      <Tabs.Protected guard={isAdmin}>
        <Tabs.Screen name="reports" options={{ title: 'Rapports' }} />
        <Tabs.Screen name="customers" options={{ title: 'Clients' }} />
      </Tabs.Protected>
      <Tabs.Screen name="more" options={{ title: 'Plus' }} />
    </Tabs>
  );
}
