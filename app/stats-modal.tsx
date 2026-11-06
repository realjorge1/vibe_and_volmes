import { Redirect } from 'expo-router';

/**
 * The artist profile and settings now live on the You screen (stats under
 * Skills, settings behind its gear). This route stays so an old link still
 * lands in the right place.
 */
export default function StatsModal() {
  return <Redirect href={{ pathname: '/you-modal', params: { settings: '1' } }} />;
}
