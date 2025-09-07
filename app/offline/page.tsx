import { Metadata } from 'next';
import { OfflineContent } from '../../components/pwa/offline-content';

export const metadata: Metadata = {
  title: 'Offline - VTON AI',
  description: 'You are currently offline. Some features may not be available.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function OfflinePage() {
  return <OfflineContent />;
}