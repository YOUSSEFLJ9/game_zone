// Copied from backend/parcheesi-service/src so the 2D page can run the same
// rules in the browser when no game server is reachable (for example on a
// Vercel preview). Keep in sync with the service; only imports and logging
// were changed.
export const PORT= 5555;
export const colors = ['RED' , 'YELLOW' , 'BLUE' , 'GREEN'];