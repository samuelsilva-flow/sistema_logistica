// lib/trackingUtils.ts
export function generateTrackingCode(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = "BR";
  
  for (let i = 0; i < 9; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  
  code += "BR";
  return code;
}

export function calculateEstimatedDelivery(shippedAt: Date): Date {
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
