export enum genderEnum {
  MALE = "male",
  FEMALE = "female",
}

export enum roleEnum {
  USER = "user",
  ADMIN = "admin",
  SUPER_ADMIN = "super_admin",
}

export enum tokenTypeEnum {
  ACCESS_TOKEN = "access_token",
  REFRESH_TOKEN = "refresh_token",
}

export enum providerEnum {
  SYSTEM = "system",
  GOOGLE = "google",
}


export const emailOTPExpiration = 300;
export const allowedExtension = {
  image: ["png"],
  video: ["mp4"],
  application: ["xlsx", "pdf"],
} as const;