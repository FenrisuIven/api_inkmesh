import { IsString, IsEmail, IsNotEmpty } from 'class-validator';

export class UserSyncDto {
  @IsString()
  @IsNotEmpty()
  auth0Id: string;

  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty()
  username: string;
}
