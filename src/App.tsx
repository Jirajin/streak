/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AuthProvider, useAuth } from './lib/AuthContext';
import { Landing } from './components/Landing';
import { Pairing } from './components/Pairing';
import { Home } from './components/Home';

function AppContent() {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center romantic-gradient">
        <div className="relative">
           <div className="w-24 h-24 border-4 border-romantic-100 border-t-romantic-500 rounded-full animate-spin"></div>
           <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-3 h-3 bg-romantic-500 rounded-full animate-ping"></div>
           </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Landing />;
  }

  if (profile && !profile.partnerId) {
    return <Pairing />;
  }

  return <Home />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
