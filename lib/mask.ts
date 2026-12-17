/** 성 또는 첫 글자만 남기고 나머지는 가립니다. */
export function maskName(name: string) {
  const chars = [...name.trim()];
  if (chars.length === 0) return "";
  return `${chars[0]}${"*".repeat(Math.max(chars.length - 1, 1))}`;
}

/** 16자리 카드번호를 앞 8자리, 가운데 별, 뒤 8자리로 보여 줍니다. */
export function maskCard(card: string) {
  const digits = card.replace(/\D/g, "");
  if (digits.length < 16) return "";
  return `${digits.slice(0, 8)}****${digits.slice(-8)}`;
}

export function cardDigits(card: string) {
  return card.replace(/\D/g, "");
}
