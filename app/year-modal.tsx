import { Redirect } from 'expo-router';

/**
 * The music year now lives in the Story, at the year zoom (Story · Year). This route stays
 * so an old link still lands in the right place.
 */
export default function YearModal() {
  return <Redirect href={{ pathname: '/story-modal', params: { zoom: 'year' } }} />;
}
