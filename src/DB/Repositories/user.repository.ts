import { Model } from "mongoose";
import { IUser } from "../../common/types/interfaces.types.js";
import UserModel from "../models/user.model.js";
import BaseRepository from "./base.repository.js";

export class UserRepository extends BaseRepository<IUser> {
  constructor() {
    super(UserModel as unknown as Model<IUser>);
  }
}