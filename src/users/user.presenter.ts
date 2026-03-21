import { User } from '../../generated/prisma/client';

export class UserPresenter {
  constructor(readonly user: User) {}

  toJSON() {
    return {
      id: this.user.id,
      name: this.user.name,
      email: this.user.email,
      roles: this.user.roles,
      accountStatus: this.user.accountStatus,
      unitLabel: this.user.unitLabel,
      createdAt: this.user.createdAt,
      updatedAt: this.user.updatedAt,
    };
  }
}
