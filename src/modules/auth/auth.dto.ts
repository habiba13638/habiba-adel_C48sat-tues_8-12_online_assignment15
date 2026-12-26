import { genderEnum } from "../../common/types/enum";


export type signUpBody = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  age?: number;
  phone?: string ;
  gender: genderEnum;
}