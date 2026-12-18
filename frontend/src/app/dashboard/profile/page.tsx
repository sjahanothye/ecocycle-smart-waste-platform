import React from 'react';
import { ProfileEditor } from '@/components/shared/ProfileEditor';

export default function CustomerProfilePage() {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Customer Profile</h2>
        <p className="text-sm text-slate-500">
          View and update your personal details
        </p>
      </div>
      <ProfileEditor />
    </div>
  );
}
