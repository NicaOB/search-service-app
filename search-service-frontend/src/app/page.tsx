import { SitesOverview } from '@/components/sites-overview';
import { WelcomePage } from '@/components/welcome-page';
import { auth0 } from '@/lib/auth0';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const session = await auth0.getSession();
  return session ? <SitesOverview /> : <WelcomePage />;
}
