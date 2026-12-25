import { useQuery } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { Plus, X } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Avatar, Chip, Empty, Load, Row, Section, Toggle, Wrap } from '@/components/bits';
import { Button } from '@/components/Button';
import { useToast } from '@/components/feedback';
import { DateSelect, Input, TimeSelect } from '@/components/fields';
import { Press } from '@/components/Press';
import { goBack, Screen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { T } from '@/components/Text';
import { barbersQuery, servicesQuery, timeOffQuery, uploadBarberPhoto, useAddTimeOff, useDeleteTimeOff, useSaveBarber, useShop, type BarberFull } from '@/lib/api';
import { errorText } from '@/lib/errors';
import { CATEGORIES } from '@/lib/labels';
import { capitalize, addDays, dayOf, formatDay, timeOf, today, toMinutes, WEEK_ORDER, WEEKDAYS, zonedToIso } from '@/lib/time';
import { color, space } from '@/theme';

type Shift = { weekday: number; starts: string; ends: string };

export default function EditBarber() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const barbers = useQuery(barbersQuery);
  if (id === 'new') return <Form barber={null} />;
  const found = barbers.data?.find((b) => b.id === id);
  if (found) return <Form key={found.id} barber={found} />;
  return <Screen back><Load query={barbers}>{() => <Empty title="Ce barbier n’existe plus" />}</Load></Screen>;
}

function Form({ barber }: { barber: BarberFull | null }) {
  const services = useQuery(servicesQuery);
  const save = useSaveBarber();
  const toast = useToast();
  const [name, setName] = useState(barber?.name ?? '');
  const [title, setTitle] = useState(barber?.title ?? '');
  const [bio, setBio] = useState(barber?.bio ?? '');
  const [photo, setPhoto] = useState(barber?.photo_url ?? null);
  const [active, setActive] = useState(barber?.active ?? true);
  const [offers, setOffers] = useState<string[]>(barber?.serviceIds ?? []);
  const [shifts, setShifts] = useState<Shift[]>(() => barber
    ? barber.hours.map((h) => ({ weekday: h.weekday, starts: h.starts.slice(0, 5), ends: h.ends.slice(0, 5) })).sort((a, b) => toMinutes(a.starts) - toMinutes(b.starts))
    : [1, 2, 3, 4, 5].map((weekday) => ({ weekday, starts: '09:00', ends: '18:00' })));
  const [uploading, setUploading] = useState(false);
  const [tried, setTried] = useState(false);

  const change = (at: Shift, values: Partial<Shift>) => setShifts(shifts.map((x) => (x === at ? { ...x, ...values } : x)));
  const problem = (weekday: number): string | undefined => {
    const day = shifts.filter((x) => x.weekday === weekday).sort((a, b) => toMinutes(a.starts) - toMinutes(b.starts));
    if (day.some((x) => toMinutes(x.ends) <= toMinutes(x.starts))) return 'La fin doit être après le début.';
    if (day.some((x, i) => i > 0 && toMinutes(x.starts) < toMinutes(day[i - 1].ends))) return 'Ces horaires se chevauchent.';
  };
  const nameError = name.trim() ? undefined : 'Saisissez un nom.';
  const invalid = !!nameError || WEEK_ORDER.some((d) => problem(d));

  const pickPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [4, 5], quality: 0.7 });
    if (result.canceled) return;
    setUploading(true);
    try {
      const { uri, mimeType } = result.assets[0];
      setPhoto(await uploadBarberPhoto(uri, mimeType));
    } catch (e) { toast(errorText(e)); } finally { setUploading(false); }
  };
  const submit = () => {
    setTried(true);
    if (invalid) return toast(nameError ?? 'Vérifiez les horaires signalés en rouge.');
    save.mutate({ id: barber?.id ?? null, name, title, bio, photo_url: photo, active, serviceIds: offers, hours: shifts }, {
      onSuccess: () => { toast('Barbier enregistré.'); goBack('/manage/team'); },
      onError: (e) => toast(errorText(e)),
    });
  };

  return (
    <Screen back title={barber ? 'Modifier le barbier' : 'Nouveau barbier'} footer={<Button title="Enregistrer le barbier" onPress={submit} busy={save.isPending} disabled={uploading} />}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xl, marginBottom: space.xl }}>
        <Avatar name={name} photo={photo} size={96} shape="arch" />
        <View style={{ flex: 1, gap: space.sm }}>
          <Button title={photo ? 'Changer la photo' : 'Ajouter une photo'} kind="outline" compact busy={uploading} onPress={() => void pickPhoto()} />
          {photo && <Button title="Retirer la photo" kind="plain" compact onPress={() => setPhoto(null)} />}
        </View>
      </View>
      <Input label="Nom" value={name} onChangeText={setName} maxLength={80} autoCapitalize="words" error={tried ? nameError : undefined} />
      <Input label="Fonction" value={title} onChangeText={setTitle} maxLength={60} placeholder="Spécialiste du dégradé" />
      <Input label="Présentation" value={bio} onChangeText={setBio} maxLength={300} multiline />
      <Toggle label="Prend des rendez-vous" hint="Désactivez pour masquer sa fiche sans perdre son historique" value={active} onChange={setActive} />

      <Section title="Prestations proposées">
        <Load query={services}>
          {(all) => (['men', 'children'] as const).map((c) => (
            <View key={c} style={{ marginBottom: space.lg, gap: space.sm }}>
              <T v="label" c="muted">{CATEGORIES[c]}</T>
              <Wrap>{all.filter((v) => v.category === c).map((v) => <Chip key={v.id} label={v.name} on={offers.includes(v.id)} onPress={() => setOffers(offers.includes(v.id) ? offers.filter((x) => x !== v.id) : [...offers, v.id])} />)}</Wrap>
            </View>
          ))}
        </Load>
      </Section>

      <Section title="Horaires de la semaine">
        <T c="muted" style={{ marginBottom: space.md }}>Ajoutez une deuxième plage dans la journée pour garder la pause déjeuner. Les heures hors ouverture ne sont pas proposées.</T>
        {WEEK_ORDER.map((d) => {
          const mine = shifts.filter((x) => x.weekday === d);
          const last = mine[mine.length - 1];
          const issue = problem(d);
          return (
            <View key={d} style={{ paddingVertical: space.md, gap: space.sm, borderBottomWidth: 1, borderColor: color.line }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <T v="strong" style={{ flex: 1 }}>{WEEKDAYS[d]}</T>
                {!mine.length && <T v="label" c="muted" style={{ marginRight: space.md }}>Repos</T>}
                <Press accessibilityLabel={`Ajouter une plage le ${WEEKDAYS[d].toLowerCase()}`} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
                  onPress={() => setShifts([...shifts, last && toMinutes(last.ends) < 22 * 60 ? { weekday: d, starts: last.ends, ends: '22:00' } : { weekday: d, starts: '09:00', ends: '18:00' }])}>
                  <Plus size={20} color={color.gold} />
                </Press>
              </View>
              {mine.map((x, i) => (
                <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                  <TimeSelect label={`${WEEKDAYS[d]}, de`} value={x.starts} onChange={(v) => change(x, { starts: v })} />
                  <T c="muted">à</T>
                  <TimeSelect label={`${WEEKDAYS[d]}, à`} value={x.ends} onChange={(v) => change(x, { ends: v })} />
                  <Press accessibilityLabel="Retirer la plage" onPress={() => setShifts(shifts.filter((y) => y !== x))} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><X size={20} color={color.muted} /></Press>
                </View>
              ))}
              {issue && <T v="small" c="burgundyText">{issue}</T>}
            </View>
          );
        })}
      </Section>
      {barber && <TimeOff barber={barber.id} />}
    </Screen>
  );
}

function TimeOff({ barber }: { barber: string }) {
  const { tz } = useShop();
  const list = useQuery(timeOffQuery(barber));
  const add = useAddTimeOff();
  const remove = useDeleteTimeOff();
  const toast = useToast();
  const now = today(tz);
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState(now);
  const [to, setTo] = useState(now);
  const [allDay, setAllDay] = useState(true);
  const [starts, setStarts] = useState('12:00');
  const [ends, setEnds] = useState('14:00');
  const [reason, setReason] = useState('');
  const start = zonedToIso(from, allDay ? '00:00' : starts, tz);
  const end = allDay ? zonedToIso(addDays(to, 1), '00:00', tz) : zonedToIso(to, ends, tz);
  const upcoming = list.data?.filter((o) => new Date(o.ends_at) > new Date()) ?? [];
  const label = (o: { starts_at: string; ends_at: string }) => {
    const whole = timeOf(o.starts_at, tz) === '00:00' && timeOf(o.ends_at, tz) === '00:00';
    const a = dayOf(o.starts_at, tz);
    const b = whole ? addDays(dayOf(o.ends_at, tz), -1) : dayOf(o.ends_at, tz);
    if (whole) return a === b ? formatDay(a) : `${formatDay(a)} au ${formatDay(b)}`;
    return `${formatDay(a)} ${timeOf(o.starts_at, tz)} à ${a === b ? '' : `${formatDay(b)} `}${timeOf(o.ends_at, tz)}`;
  };
  const submit = () => add.mutate({ barber_id: barber, starts_at: start, ends_at: end, reason: reason.trim() || null }, {
    onSuccess: (clashes) => {
      setOpen(false);
      setReason('');
      if (!clashes) return toast('Absence ajoutée.');
      toast(`Absence ajoutée. ${clashes} rendez-vous à déplacer sur cette période.`);
      router.push('/manage/calendar');
    },
    onError: (e) => toast(errorText(e)),
  });
  return (
    <Section title="Absence" action={<Button title="Ajouter" icon={Plus} kind="outline" compact onPress={() => setOpen(true)} />}>
      {upcoming.length ? upcoming.map((o) => (
        <Row key={o.id} title={capitalize(label(o))} sub={o.reason ?? undefined}
          right={<Press accessibilityLabel={`Retirer l’absence ${label(o)}`} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} onPress={() => remove.mutate(o.id, { onError: (e) => toast(errorText(e)) })}><X size={20} color={color.muted} /></Press>} />
      )) : <T c="muted">Aucune prévue.</T>}
      <Sheet open={open} onClose={() => setOpen(false)} title="Ajouter une absence">
        <DateSelect label="Du" value={from} min={now} onChange={(d) => { if (!d) return; setFrom(d); if (d > to) setTo(d); }} />
        <DateSelect label="Au" value={to} min={from} onChange={(d) => { if (d) setTo(d); }} />
        <Toggle label="Toute la journée" value={allDay} onChange={setAllDay} />
        {!allDay && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.lg }}>
            <TimeSelect label="Début" value={starts} onChange={setStarts} /><T c="muted">à</T><TimeSelect label="Fin" value={ends} onChange={setEnds} />
          </View>
        )}
        <View style={{ height: space.lg }} />
        <Input label="Motif" hint="Facultatif. Visible par l’équipe seulement." value={reason} onChangeText={setReason} maxLength={120} error={end <= start ? 'La fin doit être après le début.' : undefined} />
        <Button title="Ajouter une absence" onPress={submit} busy={add.isPending} disabled={end <= start} />
      </Sheet>
    </Section>
  );
}
