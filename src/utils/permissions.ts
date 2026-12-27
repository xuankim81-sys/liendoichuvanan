import { UserRole } from '../types';

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'Quản trị viên',
  TPT: 'Tổng phụ trách Đội',
  GVPT: 'GV phụ trách Chi đội',
  VIEWER: 'Người xem',
};

export interface Permissions {
  canManageUsers: boolean;
  canManageSettings: boolean;
  canManageCover: boolean;
  canManageBackup: boolean;
  canLockCompetition: boolean;
  canUnlockCompetition: boolean;
  canEditAfterLock: boolean;
  canEditUnionData: boolean;
  canEditTeams: boolean;
  canDeleteRecords: boolean;
  canEditScores: boolean;
  canManageYear: boolean;
}

export function getPermissions(role: UserRole): Permissions {
  switch (role) {
    case 'ADMIN':
      return {
        canManageUsers: true,
        canManageSettings: true,
        canManageCover: true,
        canManageBackup: true,
        canLockCompetition: true,
        canUnlockCompetition: true,
        canEditAfterLock: true,
        canEditUnionData: true,
        canEditTeams: true,
        canDeleteRecords: true,
        canEditScores: true,
        canManageYear: true,
      };
    case 'TPT':
      return {
        canManageUsers: false,
        canManageSettings: false,
        canManageCover: false,
        canManageBackup: true,
        canLockCompetition: true,
        canUnlockCompetition: false,
        canEditAfterLock: false,
        canEditUnionData: true,
        canEditTeams: true,
        canDeleteRecords: true,
        canEditScores: true,
        canManageYear: false,
      };
    case 'GVPT':
      return {
        canManageUsers: false,
        canManageSettings: false,
        canManageCover: false,
        canManageBackup: false,
        canLockCompetition: false,
        canUnlockCompetition: false,
        canEditAfterLock: false,
        canEditUnionData: false,
        canEditTeams: false,
        canDeleteRecords: false,
        canEditScores: false,
        canManageYear: false,
      };
    case 'VIEWER':
    default:
      return {
        canManageUsers: false,
        canManageSettings: false,
        canManageCover: false,
        canManageBackup: false,
        canLockCompetition: false,
        canUnlockCompetition: false,
        canEditAfterLock: false,
        canEditUnionData: false,
        canEditTeams: false,
        canDeleteRecords: false,
        canEditScores: false,
        canManageYear: false,
      };
  }
}
