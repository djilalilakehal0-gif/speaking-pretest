import { router, type Href } from 'expo-router';

/** Back to what the person was doing, or to the right home for their role. */
export function afterAuth(next?: string) {
  // `next` comes from the URL, so only paths inside the app are followed.
  if (next && /^\/(?!\/)/.test(next)) router.dismissTo(next as Href);
  else { if (router.canDismiss()) router.dismissAll(); router.replace('/'); }
}
