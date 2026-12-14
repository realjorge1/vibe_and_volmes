import { Redirect } from 'expo-router';

/** The numbers live on Statistics now. This route stays so an old link still lands there. */
export default function StatsModal() {
  return <Redirect href="/stats" />;
}
