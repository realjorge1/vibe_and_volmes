import { Redirect } from 'expo-router';

/**
 * The Chronicle now lives in the Story, at the career zoom (Story · Career). This route stays
 * so an old link still lands in the right place.
 */
export default function ChronicleModal() {
  return <Redirect href={{ pathname: '/story-modal', params: { zoom: 'career' } }} />;
}
