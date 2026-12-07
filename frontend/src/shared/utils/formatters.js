export const formatPrice = (amount) => {
  if (amount === null || amount === undefined) return '۰ تومان';
  return `${Number(amount).toLocaleString('fa-IR')} تومان`;
};

export const toPersianDigits = (str) => {
  if (str === null || str === undefined) return '';
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(str).replace(/\d/g, (d) => persianDigits[Number(d)]);
};

export const formatTime = (timeStr) => {
  if (!timeStr) return '';
  return toPersianDigits(timeStr.slice(0, 5)); // Converts "13:00:00" -> "۱۳:۰۰"
};

export const formatJalaliDate = (isoDateStr, includeWeekday = true) => {
  if (!isoDateStr) return '';
  try {
    // Parse YYYY-MM-DD safely without timezone shift
    const [year, month, day] = isoDateStr.split('-').map(Number);
    const dateObj = new Date(year, month - 1, day);

    const options = includeWeekday
      ? { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }
      : { year: 'numeric', month: 'long', day: 'numeric' };

    return new Intl.DateTimeFormat('fa-IR', options).format(dateObj);
  } catch (e) {
    return toPersianDigits(isoDateStr);
  }
};