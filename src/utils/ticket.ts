export function generateTicketNumber(): string {
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  return `ASQ-${randomPart}`;
}