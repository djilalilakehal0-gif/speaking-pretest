import { Tabs } from 'expo-router/js-tabs';
import { CalendarDays, ChartNoAxesColumn, LayoutDashboard, Menu, UsersRound } from 'lucide-react-native';

import { TabBar, type TabItem } from '@/components/TabBar';
import { useSession } from '@/lib/session';
import { color } from '@/theme';

const ALL: Record<string, TabItem> = {
  index: { title: 'Today', icon: LayoutDashboard },
  calendar: { title: 'Calendar', icon: CalendarDays },
  reports: { title: 'Reports', icon: ChartNoAxesColumn },
  customers: { title: 'Customers', icon: UsersRound },
  more: { title: 'More', icon: Menu },
};
const BARBER = { calendar: ALL.calendar, more: ALL.more };

export default function ManageTabs() {
  const { isAdmin } = useSession();
  return (
    <Tabs tabBar={(props) => <TabBar {...props} items={isAdmin ? ALL : BARBER} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: color.ink } }}>
      <Tabs.Protected guard={isAdmin}>
        <Tabs.Screen name="index" options={{ title: 'Today' }} />
      </Tabs.Protected>
      <Tabs.Screen name="calendar" options={{ title: 'Calendar' }} />
      <Tabs.Protected guard={isAdmin}>
        <Tabs.Screen name="reports" options={{ title: 'Reports' }} />
        <Tabs.Screen name="customers" options={{ title: 'Customers' }} />
      </Tabs.Protected>
      <Tabs.Screen name="more" options={{ title: 'More' }} />
    </Tabs>
  );
}
