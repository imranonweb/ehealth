import { Building2 } from 'lucide-react';
import { OrganizationProfileForm } from '../../components/providers/OrganizationProfileForm';

export function HospitalProfile() {
  return (
    <OrganizationProfileForm
      pageTitle="Hospital Facility Profile"
      pageSubtitle="Manage your institutional accreditation, contact numbers, and facility location."
      roleLabel="Accredited Medical Facility"
      nameLabel="Hospital / Medical Center Name"
      addressLabel="Hospital Address & Location"
      saveLabel="Save Hospital Profile"
      avatarClass="avatar-teal"
      IconComponent={Building2}
    />
  );
}
