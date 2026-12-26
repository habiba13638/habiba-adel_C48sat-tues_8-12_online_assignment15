import { config } from "dotenv";

config({
  path: [`.${process.env.NODE_ENV ?? "dev"}.env`, ".env"],
});

export const envConfig = {
  app: {
    port: process.env.PORT ?? 3000,
    nodeEnv: process.env.NODE_ENV ?? "dev",
  },
  database: {
    MONGO_URI:
      process.env.MONGO_URI ??
      "mongodb+srv://24habeba_db_user:qwertyuiop123@cluster0.mongodb.net/assignment_15?retryWrites=true&w=majority",
  },
  encryption: {
    ENCRYPTION_KEY:
      process.env.ENC_KEY ??
      "b61d329b2476796248565c79ecb0aaf108fe1c8472f0ce76664741d95e3ef222",
    IV_LENGTH: process.env.ENC_IV_LENGTH ?? "16",
  },
  jwt: {
    user: {
      accessSignature:
        process.env.JWT_ACCESS_SECRET_USER ?? "assignment15_user_access_secret",
      accessExpiration: process.env.JWT_ACCESS_EXP_USER ?? "1h",
      refreshSignature:
        process.env.JWT_REFRESH_SECRET_USER ?? "assignment15_user_refresh_secret",
      refreshExpiration: process.env.JWT_REFRESH_EXP_USER ?? "7d",
    },
    admin: {
      accessSignature:
        process.env.JWT_ACCESS_SECRET_ADMIN ?? "assignment15_admin_access_secret",
      accessExpiration: process.env.JWT_ACCESS_EXP_ADMIN ?? "1h",
      refreshSignature:
        process.env.JWT_REFRESH_SECRET_ADMIN ??
        "assignment15_admin_refresh_secret",
      refreshExpiration: process.env.JWT_REFRESH_EXP_ADMIN ?? "7d",
    },
  },
  cors: {
    whitelistedOrigins: process.env.CORS_WHITELISTED_ORIGINS?.split(",") ?? [],
  },
  email: {
  user: process.env.EMAIL_USER,
  pass: process.env.EMAIL_PASS,
},
redis: {
  url: process.env.REDIS_URL,
},


};