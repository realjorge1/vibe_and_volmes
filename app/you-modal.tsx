import { Redirect, useLocalSearchParams } from 'expo-router';

/**
 * Who the artist is lives on Profile now, and the settings on their own
 * page. This route stays so an old link still lands in the right place.
 */
export default function YouModal() {
  const { settings } = useLocalSearchParams<{ settings?: string }>();
  return <Redirect href={settings === '1' ? '/settings' : '/profile'} />;
}
