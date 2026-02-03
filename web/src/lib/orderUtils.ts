export function calculateEstimatedDelivery(shippedAt: Date | null): Date | null {
  if (!shippedAt) return null;

  let businessDays = 0;
  const deliveryDate = new Date(shippedAt);

  while (businessDays < 5) {
    deliveryDate.setDate(deliveryDate.getDate() + 1);
    const dayOfWeek = deliveryDate.getDay();
    
    // Ignora sábado (6) e domingo (0)
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      businessDays++;
    }
  }

  return deliveryDate;
}
