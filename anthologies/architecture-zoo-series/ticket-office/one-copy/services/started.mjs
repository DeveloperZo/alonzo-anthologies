const LATE = 15 * 60 * 1000;

export const hasStarted = (event, now) => new Date(event.startsAt).getTime() + LATE <= now;
