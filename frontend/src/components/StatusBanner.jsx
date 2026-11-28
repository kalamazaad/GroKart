import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { TARGET_BACKEND } from '../services/api';

export default function StatusBanner({ isOnline, onRetry, checking }) {
  if (isOnline) return null;

  const isRender = TARGET_BACKEND.includes('onrender.com');

  return (
    <div className="bg-amber-50 border-b border-amber-200 px-4 py-3 text-amber-900">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-sm">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5 md:mt-0" />
          <div>
            <span className="font-semibold">Backend Gateway ({TARGET_BACKEND}) is currently offline or sleeping.</span>{' '}
            <span>
              {isRender
                ? 'Render free instances spin down after inactivity. Click "Check Connection" — it may take ~45-50s to wake up.'
                : 'Please verify that your backend microservices and API Gateway are running.'}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 self-end md:self-auto flex-shrink-0">
          <button
            onClick={onRetry}
            disabled={checking}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-800 text-xs font-semibold rounded-md transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
            {checking ? 'Waking up / Checking...' : 'Check Connection'}
          </button>
        </div>
      </div>
    </div>
  );
}
