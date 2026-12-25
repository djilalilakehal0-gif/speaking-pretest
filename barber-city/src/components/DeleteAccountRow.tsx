import { router } from 'expo-router';
import { Trash2 } from 'lucide-react-native';

import { deleteAccount } from '@/lib/api';
import { errorText } from '@/lib/errors';
import { useSession } from '@/lib/session';

import { Row } from './bits';
import { useConfirm, useToast } from './feedback';

/** Both app stores ask for this wherever an account can be made. One account serves both apps. */
export function DeleteAccountRow() {
  const { signOut } = useSession();
  const confirm = useConfirm();
  const toast = useToast();
  const remove = async () => {
    if (!(await confirm({
      title: 'Delete your account?', yes: 'Delete account', no: 'Keep it', danger: true,
      body: 'Your profile, children and upcoming bookings are removed for good. This can’t be undone.',
    }))) return;
    try {
      await deleteAccount();
      await signOut();
      router.replace('/');
      toast('Your account is deleted.');
    } catch (e) { toast(errorText(e)); }
  };
  return <Row icon={Trash2} title="Delete account" danger onPress={() => void remove()} />;
}
