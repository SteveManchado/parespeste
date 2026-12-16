// La última sala en la que entraste y de la que no saliste (para «Volver a tu sala» en el inicio).
const LAST_ROOM = 'pp_last_room';

export const lastRoom = () => (typeof window !== 'undefined' ? localStorage.getItem(LAST_ROOM) : null);

export const rememberRoom = (code: string) => localStorage.setItem(LAST_ROOM, code);

export const forgetRoom = (code: string) => {
  if (localStorage.getItem(LAST_ROOM) === code) localStorage.removeItem(LAST_ROOM);
};
