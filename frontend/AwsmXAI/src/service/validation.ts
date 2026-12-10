export const USERNAME_RULES = [
  { test: (v: string) => v.length >= 3 && v.length <= 20, msg: "3–20 characters" },
  { test: (v: string) => /^[A-Za-z]/.test(v),             msg: "Must start with a letter" },
  { test: (v: string) => /^[A-Za-z0-9_]+$/.test(v),       msg: "Letters, numbers, _ only" },
];

export const PASSWORD_RULES = [
  { id: "pw-len",   test: (v: string) => v.length >= 8, msg: "At least 8 characters" },
  { id: "pw-upper", test: (v: string) => /[A-Z]/.test(v), msg: "Uppercase letter" },
  { id: "pw-lower", test: (v: string) => /[a-z]/.test(v), msg: "Lowercase letter" },
//   { id: "pw-num",   test: (v: string) => /\d/.test(v), msg: "Number" },
//   { id: "pw-sym",   test: (v: string) => /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(v), msg:"Special character" },
];

export function validateUsername(v:string) {
  return USERNAME_RULES.filter(r => !r.test(v)).map(r => r.msg);
}

export function validatePassword(v:string) {
  return PASSWORD_RULES.filter(r => !r.test(v)).map(r => r.msg);
}

export function validateLoginPassword(v:string) {
  if (!v || v.length === 0) return ["Password is required"];
  return [];
}

export function validateEmail(v:string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? [] : ["Enter a valid email address"];
}

export function validatePersonName(v:string) {
  const errs = [];
  if (!v || v.length < 2) errs.push("Name must be at least 2 characters");
  if (v && v.length > 50) errs.push("Name must be under 50 characters");
  return errs;
}


