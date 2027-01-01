import { Redirect } from 'expo-router';

import { useStarglow } from '../store/useStarglow';

export default function Index() {
  const hasChallenge = useStarglow((s) => s.challenge !== null);
  return <Redirect href={hasChallenge ? '/today' : '/onboarding'} />;
}
