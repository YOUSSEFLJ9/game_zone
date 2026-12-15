import { DB_SERVICE_URL } from "./serviceUrls";
export const API_ROUTES = {
    FIND_USER_BY_EMAIL_OR_USERNAME: `${DB_SERVICE_URL}/api/auth/findUserByEmailOrUserName`,
    CREATE_USER: `${DB_SERVICE_URL}/api/auth/createUser`,
    ADD_NEW_RADAR_DATA_ROW: `${DB_SERVICE_URL}/api/auth/addNewRadarDataRow`,
    ADD_NEW_CHARTS_DATA_ROWS: `${DB_SERVICE_URL}/api/auth/addNewChartsDataRows`,
    DELETE_USER_BY_ID: `${DB_SERVICE_URL}/api/auth/deleteUserById`,
    FIND_USER_BY_EMAIL: `${DB_SERVICE_URL}/api/auth/findUserByEmail`,
    SAVE_VERIFICATION_CODE: `${DB_SERVICE_URL}/api/auth/saveVerificationCode`,
    GET_VERIFICATION_CODE : `${DB_SERVICE_URL}/api/auth/getVerificationCode`,
    VERIFY_USER_EMAIL : `${DB_SERVICE_URL}/api/auth/verifyUserEmail`,
    UPDATE_VERIFICATION_CODE : `${DB_SERVICE_URL}/api/auth/updateVerificationCode`,
    FIND_USER_BY_ID: `${DB_SERVICE_URL}/api/auth/findUserById`,
    SAVE_INIT_OTP: `${DB_SERVICE_URL}/api/auth/twoFASetup`,
    TWOFA_ENABLE: `${DB_SERVICE_URL}/api/auth/twoFAEnable`,
    TWOFA_VERIFY: `${DB_SERVICE_URL}/api/auth/twoFAVerify`,
    TWOFA_DISABLE: `${DB_SERVICE_URL}/api/auth/twoFADisable`,
};