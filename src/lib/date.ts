export const getLocalDateKey = (date = new Date()): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const getOffsetLocalDateKey = (offsetDays: number, baseDate = new Date()): string => {
  const shiftedDate = new Date(baseDate);
  shiftedDate.setDate(shiftedDate.getDate() + offsetDays);
  return getLocalDateKey(shiftedDate);
};
