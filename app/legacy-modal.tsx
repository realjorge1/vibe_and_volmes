import { Redirect } from 'expo-router';

/**
 * Legacy now lives in the Story, at the bloodline zoom (Story · Bloodline). This route stays
 * so an old link still lands in the right place.
 */
export default function LegacyModal() {
  return <Redirect href={{ pathname: '/story-modal', params: { zoom: 'bloodline' } }} />;
}
