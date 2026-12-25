import { useQuery } from '@tanstack/react-query';

import { Load, Row, Section } from '@/components/bits';
import { Screen } from '@/components/Screen';
import { closuresQuery, hoursQuery, useShop } from '@/lib/api';
import { formatDay, today, WEEK_ORDER, weekdayOf, WEEKDAYS } from '@/lib/time';

export default function Hours() {
  const { tz } = useShop();
  const hours = useQuery(hoursQuery);
  const closures = useQuery(closuresQuery).data?.filter((c) => c.ends_on >= today(tz)) ?? [];
  const now = weekdayOf(today(tz));
  return (
    <Screen back title="Opening hours">
      <Load query={hours}>
        {(rows) => WEEK_ORDER.map((d) => {
          const h = rows.find((r) => r.weekday === d);
          return <Row key={d} title={WEEKDAYS[d]} sub={d === now ? 'Today' : undefined} right={!h || h.closed ? 'Closed' : `${h.opens.slice(0, 5)} to ${h.closes.slice(0, 5)}`} />;
        })}
      </Load>
      {closures.length > 0 && (
        <Section title="Closed on these dates">
          {closures.map((c) => <Row key={c.id} title={c.starts_on === c.ends_on ? formatDay(c.starts_on) : `${formatDay(c.starts_on)} to ${formatDay(c.ends_on)}`} sub={c.reason ?? undefined} />)}
        </Section>
      )}
    </Screen>
  );
}
