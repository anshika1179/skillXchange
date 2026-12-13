export function paiseToRupees(paise) {
  return Math.round((Number(paise) || 0) / 100);
}

export function formatINR(paise) {
  return `₹${paiseToRupees(paise)}`;
}
