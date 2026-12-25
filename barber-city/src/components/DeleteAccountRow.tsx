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
      title: 'Supprimer votre compte ?', yes: 'Supprimer le compte', no: 'Conserver', danger: true,
      body: 'Votre profil, vos enfants et vos rendez-vous à venir seront supprimés définitivement. Cette action est irréversible.',
    }))) return;
    try {
      await deleteAccount();
      await signOut();
      router.replace('/');
      toast('Votre compte est supprimé.');
    } catch (e) { toast(errorText(e)); }
  };
  return <Row icon={Trash2} title="Supprimer le compte" danger onPress={() => void remove()} />;
}
