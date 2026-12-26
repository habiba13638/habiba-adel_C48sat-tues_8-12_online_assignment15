import jwt, { JwtPayload } from "jsonwebtoken";
import {envConfig} from "../../config/env.config.js";
import { roleEnum, tokenTypeEnum } from "../types/enum.js";
import {
  IDecodeTokenPayload,
  IGenerateTokenPayload,
  ISignatures,
  ISignaturePayload,
  IVerifyTokenPayload,
  IVerifyTokenResponse,
} from "../types/interfaces.types.js";
import {
  BadRequestException,
  UnauthorizedException,
} from "../utils/errors/exception.errors.js";
import { UserRepository } from "../../DB/Repositories/user.repository.js";
import redisService from "./redis.service.js";

const jwtConfig = envConfig.jwt;

class TokenService {
  private userRepo = new UserRepository();

  generateToken = ({
    payload = {},
    secret = "",
    options = {},
  }: IGenerateTokenPayload): string => {
    return jwt.sign(payload, secret, options);
  };

  verifyToken = ({
    token,
    secret = "",
    options = {},
  }: IVerifyTokenPayload): IVerifyTokenResponse => {
    return jwt.verify(token, secret, options) as IVerifyTokenResponse;
  };

  decodeToken = async ({ token, tokenType }: IDecodeTokenPayload) => {
    const data = jwt.decode(token);
    const role = (data as { role: string })?.role;
    if (!role)
      throw new BadRequestException(
        "Role not found in token",
        null,
        "MISSING_ROLE"
      );

    const signature: string = this.getSignuatureByRoleAndType({
      role,
      tokenType,
    });

    const decodedData = this.verifyToken({ token, secret: signature });
    const _id = (decodedData as any)?._id;
    if (!_id)
      throw new BadRequestException(
        "Invalid token payload",
        null,
        "MISSING_ID"
      );

    const isTokenBlackListed = await redisService.get(
      `bl_${tokenType}_${(decodedData as JwtPayload).jti}`
    );
    if (isTokenBlackListed)
      throw new UnauthorizedException(
        "This token is revoked try to re-login",
        null,
        "UNAUTHORIZED"
      );

    const user = await this.userRepo.findDocumentById({
      id: _id,
      projection: { password: -1 },
    });
    if (!user) {
      throw new BadRequestException(
        "User not found",
        null,
        "UNAUTHORIZED"
      );
    }

    return { user, tokenData: decodedData };
  };

  detectRoleSecrets = (role: string): ISignatures => {
    let signatures: any;

    if (role === roleEnum.USER) {
      signatures = jwtConfig.user;
    } else if (role === roleEnum.ADMIN || role === roleEnum.SUPER_ADMIN) {
      signatures = jwtConfig.admin;
    } else {
      throw new BadRequestException("Invalid role", null, "INVALID_ROLE");
    }

    return signatures;
  };

  getSignuatureByRoleAndType = ({
    role,
    tokenType,
  }: ISignaturePayload): string => {
    const roleSignatures = this.detectRoleSecrets(role) as any;

    let signature: string;
    switch (tokenType) {
      case tokenTypeEnum.ACCESS_TOKEN:
        signature = roleSignatures.accessSignature;
        break;
      case tokenTypeEnum.REFRESH_TOKEN:
        signature = roleSignatures.refreshSignature;
        break;
      default:
        throw new BadRequestException(
          "Invalid token type",
          null,
          "INVALID_TOKEN_TYPE"
        );
    }

    return signature;
  };
}

export default TokenService;