import { UserRole } from '../interfaces/IUserRole';

export function getUserRole(customClaims: any): UserRole {
    return customClaims?.role || 'user';
}

export function isUserAdmin(customClaims: any): boolean {
    return customClaims?.isAdmin === true || customClaims?.role === 'admin';
}

export function parseCustomClaims(idTokenResult: any) {
    const claims = idTokenResult?.claims || {};
    
    return {
        role: getUserRole(claims),
        isAdmin: isUserAdmin(claims),
        rawClaims: claims
    };
}

export function hasPermission(userRole: UserRole, requiredRole: UserRole): boolean {
    if (requiredRole === 'admin') {
        return userRole === 'admin';
    }
    // Pour 'user', tous les utilisateurs authentifiés ont accès
    return true;
}
