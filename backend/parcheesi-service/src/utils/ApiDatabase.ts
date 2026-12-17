import { DB_SERVICE_URL } from "./serviceUrls";
const host = `${DB_SERVICE_URL}`;

export const ApidataBase = {
     // routes Parchisi service
    SetstartGame: `${host}/api/parchisi/startGame`,
    SetendGame: `${host}/api/parchisi/end`,
    getGameid: `${host}/api/parchisi/game/:`,
    getUsergames: `${host}/api/parchisi/user/:username/games`,
    getuserdata: `${host}/api/dashboard/users/`,
    // end routes Parchisi service
}