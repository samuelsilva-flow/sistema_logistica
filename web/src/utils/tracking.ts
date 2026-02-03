const TRACKING_CODE_PREFIX = process.env.TRACKING_CODE_PREFIX || "PL";
const TRACKING_CODE_SUFFIX = process.env.TRACKING_CODE_SUFFIX || "PL";

export function generateTrackingCode(
  prefix: string = TRACKING_CODE_PREFIX,
  suffix: string = TRACKING_CODE_SUFFIX,
): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = prefix;
  for (let i = 0; i < 9; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  code += suffix;
  return code;
}
