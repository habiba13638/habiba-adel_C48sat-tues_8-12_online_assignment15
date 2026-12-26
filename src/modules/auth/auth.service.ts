import crypto from "crypto";
import {
  BadRequestException,
  ConflictException,
} from "../../common/utils/errors/exception.errors.js";
import { UserRepository } from "../../DB/Repositories/user.repository.js";
import { SecurityService } from "../../common/services/security.service.js";
import redisService from "../../common/services/redis.service.js";
import { eventEmitter } from "../../common/services/email.service.js";
import TokenService from "../../common/services/token.service.js";
import { envConfig } from "../../config/env.config.js";
import { IUser } from "../../common/types/interfaces.types.js";
import { roleEnum, tokenTypeEnum } from "../../common/types/enum.js";

type signUpBody = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  age?: number;
  phone?: string;
};

type googleSignInBody = {
  idToken?: string;
  accessToken?: string;
};

const userEnvConfig = envConfig.jwt.user;

class AuthenticationService {
  private userRepo = new UserRepository();
  private securityService = new SecurityService();
  private tokenService = new TokenService();

  healthCheck() {
    return { message: "Authentication service is healthy" };
  }

  async handleSendingVerificationOtp(email: string) {
    const otp = crypto.randomInt(100000, 1000000).toString();
    console.log("OTP CODE:", otp);
    const hashedOtp = await this.securityService.hash(otp);
    eventEmitter.emit("sendMailEvent", {
      to: email,
      subject: "Email Verification",
      html: `
        <h1>This is your Verification OTP</h1>
        <h2>${otp}</h2>
        <h3>This otp valid for 5 minutes</h3>
      `,
    });
    await redisService.set({
      key: `email_verification:${email}`,
      value: hashedOtp as any,
      options: { EX: 300 },
    });
  }

  async signUp(body: signUpBody) {
    const { email, password, firstName, lastName, age, phone } = body;

    const isEmailExist = await this.userRepo.findOneDocument({ email });
    if (isEmailExist) {
      throw new ConflictException(
        "Email already exists",
        {
          duplicatedEmail: email,
          duplicatedUserId: (isEmailExist as any)._id,
        },
        "EMAIL_EXISTS"
      );
    }

    let encryptedPhone: string | undefined;
    if (phone) encryptedPhone = this.securityService.encrypt(phone.toString());

    const hashedPassword = await this.securityService.hash(password);

    await this.handleSendingVerificationOtp(email);

    return this.userRepo.createDocument({
      firstName,
      lastName,
      email,
      password: hashedPassword,
      age,
      phoneNumber: encryptedPhone || undefined,
    } as any);
  }

  async verifyEmail(body: { email: string; otp: string }) {
    const { email, otp } = body;

    const storedHashedOtp = await redisService.get(
      `email_verification:${email}`
    );

    if (!storedHashedOtp) {
      throw new BadRequestException(
        "Invalid or expired OTP",
        null,
        "INVALID_OTP"
      );
    }

    const isOtpValid = await this.securityService.compareTwoHashes(
      storedHashedOtp as string,
      otp
    );

    if (!isOtpValid) {
      throw new BadRequestException("Invalid OTP", null, "INVALID_OTP");
    }

    const updatedUser = await this.userRepo.updateOneDocument(
      { email },
      { $set: { isEmailVerified: true } }
    );

    await redisService.del(`email_verification:${email}`);

    return updatedUser;
  }

  buildTokens(user: Partial<IUser> & { _id?: any; role?: string }) {
    const payload = {
      _id: user._id,
      email: user.email,
      role: user.role || roleEnum.USER,
    };

    const accessToken = this.tokenService.generateToken({
      payload,
      secret: userEnvConfig.accessSignature,
      options: {
        expiresIn: userEnvConfig.accessExpiration as any,
        jwtid: crypto.randomUUID(),
      },
    });

    const refreshToken = this.tokenService.generateToken({
      payload,
      secret: userEnvConfig.refreshSignature,
      options: {
        expiresIn: userEnvConfig.refreshExpiration as any,
        jwtid: crypto.randomUUID(),
      },
    });

    return { accessToken, refreshToken };
  }

  async login(body: { email: string; password: string }) {
    const { email, password } = body;

    const isEmailExist = await this.userRepo.findOneDocument({ email });
    if (!isEmailExist) {
      throw new BadRequestException(
        "Invalid email or password",
        null,
        "UNAUTHORIZED"
      );
    }

    const isPasswordMatched = await this.securityService.compareTwoHashes(
      (isEmailExist as any).password,
      password
    );

    if (!isPasswordMatched) {
      throw new BadRequestException(
        "Invalid email or password",
        null,
        "UNAUTHORIZED"
      );
    }

    return this.buildTokens(isEmailExist as any);
  }

  async googleSignIn(body: googleSignInBody) {
    const { idToken, accessToken } = body;

    if (!idToken && !accessToken) {
      throw new BadRequestException(
        "Google idToken or accessToken is required",
        null,
        "MISSING_GOOGLE_TOKEN"
      );
    }

    let email: string | undefined;
    let givenName = "Google";
    let familyName = "User";
    let picture: string | undefined;
    let emailVerified = false;

    if (idToken) {
      const response = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
      );
      if (!response.ok) {
        throw new BadRequestException(
          "Invalid Google token",
          null,
          "INVALID_GOOGLE_TOKEN"
        );
      }
      const info: any = await response.json();
      email = info.email;
      givenName = info.given_name || givenName;
      familyName = info.family_name || familyName;
      picture = info.picture;
      emailVerified = info.email_verified === "true" || info.email_verified === true;
    } else if (accessToken) {
      const response = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!response.ok) {
        throw new BadRequestException(
          "Invalid Google access token",
          null,
          "INVALID_GOOGLE_TOKEN"
        );
      }
      const info: any = await response.json();
      email = info.email;
      givenName = info.given_name || givenName;
      familyName = info.family_name || familyName;
      picture = info.picture;
      emailVerified = Boolean(info.email_verified);
    }

    if (!email) {
      throw new BadRequestException(
        "Google account email not found",
        null,
        "GOOGLE_EMAIL_MISSING"
      );
    }

    let user: any = await this.userRepo.findOneDocument({ email });

    if (!user) {
      const randomPassword = await this.securityService.hash(
        crypto.randomBytes(24).toString("hex")
      );
      user = await this.userRepo.createDocument({
        firstName: givenName,
        lastName: familyName,
        email,
        password: randomPassword,
        profilePicture: picture,
        isEmailVerified: emailVerified || true,
      } as any);
    } else if (!user.isEmailVerified && emailVerified) {
      user = await this.userRepo.updateOneDocument(
        { email },
        { $set: { isEmailVerified: true } }
      );
    }

    return this.buildTokens(user);
  }

  private async blacklistToken(token: string, tokenType: tokenTypeEnum) {
    const { tokenData } = await this.tokenService.decodeToken({
      token,
      tokenType,
    });
    const payload = tokenData as any;
    if (payload?.jti) {
      const nowInSeconds = Math.floor(Date.now() / 1000);
      const ttl =
        typeof payload.exp === "number"
          ? Math.max(payload.exp - nowInSeconds, 1)
          : 3600;

      await redisService.set({
        key: `bl_${tokenType}_${payload.jti}`,
        value: "revoked" as any,
        options: { EX: ttl },
      });
    }
  }

  async refreshToken(body: { refreshToken: string }) {
    const { refreshToken } = body;
    if (!refreshToken) {
      throw new BadRequestException(
        "Refresh token is required",
        null,
        "MISSING_REFRESH_TOKEN"
      );
    }

    const { user } = await this.tokenService.decodeToken({
      token: refreshToken,
      tokenType: tokenTypeEnum.REFRESH_TOKEN,
    });

    await this.blacklistToken(refreshToken, tokenTypeEnum.REFRESH_TOKEN);

    return this.buildTokens(user as any);
  }

  async logout(
    body: { refreshToken?: string; accessToken?: string },
    authHeader?: string
  ) {
    const bearerToken = authHeader?.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : undefined;

    const accessToken = body?.accessToken || bearerToken;
    const refreshToken = body?.refreshToken;

    if (!accessToken && !refreshToken) {
      throw new BadRequestException(
        "Token is required",
        null,
        "MISSING_TOKEN"
      );
    }

    if (accessToken) {
      await this.blacklistToken(accessToken, tokenTypeEnum.ACCESS_TOKEN);
    }

    if (refreshToken) {
      await this.blacklistToken(refreshToken, tokenTypeEnum.REFRESH_TOKEN);
    }

    return null;
  }

  async forgotPassword(body: { email: string }) {
    const { email } = body;
    if (!email) {
      throw new BadRequestException("Email is required", null, "MISSING_EMAIL");
    }

    const user = await this.userRepo.findOneDocument({ email });
    if (!user) {
      throw new BadRequestException("User not found", null, "USER_NOT_FOUND");
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    console.log("RESET OTP CODE:", otp);
    const hashedOtp = await this.securityService.hash(otp);

    eventEmitter.emit("sendMailEvent", {
      to: email,
      subject: "Password Reset OTP",
      html: `
        <h1>Password Reset Request</h1>
        <h2>${otp}</h2>
        <h3>This otp valid for 5 minutes</h3>
      `,
    });

    await redisService.set({
      key: `password_reset:${email}`,
      value: hashedOtp as any,
      options: { EX: 300 },
    });

    return null;
  }

  async resetPassword(body: {
    email: string;
    otp: string;
    newPassword: string;
  }) {
    const { email, otp, newPassword } = body;

    if (!email || !otp || !newPassword) {
      throw new BadRequestException(
        "Email, otp and newPassword are required",
        null,
        "MISSING_FIELDS"
      );
    }

    const storedHashedOtp = await redisService.get(`password_reset:${email}`);
    if (!storedHashedOtp) {
      throw new BadRequestException(
        "Invalid or expired OTP",
        null,
        "INVALID_OTP"
      );
    }

    const isOtpValid = await this.securityService.compareTwoHashes(
      storedHashedOtp as string,
      otp
    );

    if (!isOtpValid) {
      throw new BadRequestException("Invalid OTP", null, "INVALID_OTP");
    }

    const hashedPassword = await this.securityService.hash(newPassword);

    await this.userRepo.updateOneDocument(
      { email },
      { $set: { password: hashedPassword } }
    );

    await redisService.del(`password_reset:${email}`);

    return null;
  }
}

export default new AuthenticationService();