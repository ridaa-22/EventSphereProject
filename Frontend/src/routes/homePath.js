export function homePath(role) {
  if (role === 'Admin') return '/admin';
  if (role === 'Exhibitor') return '/exhibitor';
  return '/attendee';
}