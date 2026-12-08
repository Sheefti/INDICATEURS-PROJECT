export const getAdminToken = () => {
    return sessionStorage.getItem("admin-token");
};

export const clearAdminToken = () => {
    sessionStorage.removeItem("admin-token");
};