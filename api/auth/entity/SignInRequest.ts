import { BaseEntity } from '../../entity/BaseEntity';

export class SignInRequest extends BaseEntity {
  username: string;
  password: string;

  constructor(username = '', password = '') {
    super();
    this.username = username;
    this.password = password;
  }
}
