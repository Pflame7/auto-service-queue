export function formatPrice(value: number): string {
  return `${value.toFixed(2)} лв.`;
}

export function formatRole(role: string): string {
  if (role === 'staff') return 'Служител';
  if (role === 'admin') return 'Администратор';
  return 'Потребител';
}