
export const avatarFallback = (user) =>
  user?.name?.trim()?.[0]?.toUpperCase() || '?';
