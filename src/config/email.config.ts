import {envConfig} from "./env.config";

const { email } = envConfig;

export const emailConfig = {
  service: "gmail",
  auth: {
    user: email.user ?? "",
    pass: email.pass ?? "",
  },
};