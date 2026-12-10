import { FlaskConical } from 'lucide-react';
import { OrganizationProfileForm } from '../../components/providers/OrganizationProfileForm';

export function DiagnosticsProfile() {
  return (
    <OrganizationProfileForm
      pageTitle="Diagnostic Center Profile"
      pageSubtitle="Manage your laboratory licensing, testing facility location, and public profile."
      roleLabel="Accredited Diagnostic Laboratory"
      nameLabel="Laboratory / Center Name"
      addressLabel="Laboratory Address & Location"
      saveLabel="Save Center Profile"
      avatarClass="avatar-purple"
      IconComponent={FlaskConical}
    />
  );
}
