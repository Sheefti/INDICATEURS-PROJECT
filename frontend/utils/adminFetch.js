import { getAdminToken, clearAdminToken } from "./auth";

export class AdminAuthenticationError extends Error {
    constructor(message = "Session administrateur expirée") {
        super(message);
        this.name = "AdminAuthenticationError";
    }
}

const redirectToAdministrationLogin = () => {
    clearAdminToken();
    window.location.replace("/administration");
};

export async function adminFetch(url, options = {}) {
    const token = getAdminToken();
    if (!token) {
        redirectToAdministrationLogin();
        throw new AdminAuthenticationError("Session administrateur absente");
    }

    const response = await fetch(url, {...options, headers: {...options.headers, Authorization: `Bearer ${token}`}});
    if (response.status === 401) {
        redirectToAdministrationLogin();
        throw new AdminAuthenticationError();
    }

    return response;
}