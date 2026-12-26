import { Jwt, JwtPayload, PrivateKey, PublicKey, Secret, SignOptions, VerifyOptions } from "jsonwebtoken";
import { tokenTypeEnum } from "./enum";
import { providerEnum, genderEnum, roleEnum } from "./enum.js";
import { Document, Types } from "mongoose";
export type TokenType = (typeof tokenTypeEnum)[keyof typeof tokenTypeEnum];

export interface IGenerateTokenPayload {
  payload: string | object | Buffer;
  secret: Secret | PrivateKey;
  options?: SignOptions;
}

export interface IVerifyTokenPayload {
  token: string;
  secret: Secret | PublicKey;
  options?: VerifyOptions;
}

export type IVerifyTokenResponse = string | JwtPayload | Jwt;

export interface IDecodeTokenPayload {
  token: string;
  tokenType: TokenType;
}

export interface ISignaturePayload {
  role: string;
  tokenType: TokenType;
}

export interface ISignatures {
  accessSignature: string | undefined;
  refreshSignature: string | undefined;
  accessExpiration: string | undefined;
  refreshExpiration: string | undefined;
}

export interface IUser extends Document {
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  password: string;
  gender: genderEnum;
  role: roleEnum;
  isEmailVerified: boolean;
  profilePicture: string;
  coverPictures: string[];
  provider: providerEnum;
  googleSub: string;
  phoneNumber: string;
  age: number;
  bio?: string;
  isPrivate?: boolean;
  followers?: Types.ObjectId[];
  following?: Types.ObjectId[];
}