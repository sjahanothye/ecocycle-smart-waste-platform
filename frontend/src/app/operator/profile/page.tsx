import React from 'react';
import { ProfileEditor } from '@/components/shared/ProfileEditor';

export default function OperatorProfilePage() {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Operator Profile</h2>
        <p className="text-sm text-slate-500">
          View and update your operator profile information
        </p>
      </div>
      <ProfileEditor />
    </div>
  );
}
