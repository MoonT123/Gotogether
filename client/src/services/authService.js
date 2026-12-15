const EMAIL = /^\S+@\S+\.\S+$/;
export const isValidEmail = (value) => EMAIL.test(String(value || '').trim());
