import { Schema, model } from "mongoose";
import { IUser } from "../../common/types/interfaces.types.js";

const userSchema = new Schema<IUser>(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    age: { type: Number },
    phoneNumber: { type: String },
    isEmailVerified: { type: Boolean, default: false },
    bio: { type: String, trim: true, default: "" },
    isPrivate: { type: Boolean, default: false },
    followers: [{ type: Schema.Types.ObjectId, ref: "User" }],
    following: [{ type: Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

const User = model<IUser>("User", userSchema);

export default User;