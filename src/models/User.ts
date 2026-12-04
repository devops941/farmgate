import mongoose, { Schema, Document, Model } from "mongoose";

export type UserRole = "farmer" | "buyer" | "admin";
export type AccountStatus = "active" | "pending_review" | "suspended";

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  phone?: string;
  farmName?: string;
  location: {
    district?: string;
    town?: string;
    address?: string;
  };
  accountStatus: AccountStatus;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ["farmer", "buyer", "admin"], required: true },
    phone: { type: String, trim: true, maxlength: 30 },
    farmName: { type: String, trim: true, maxlength: 150 },
    location: {
      district: { type: String, trim: true, default: "" },
      town: { type: String, trim: true, default: "" },
      address: { type: String, trim: true, default: "" },
    },
    accountStatus: {
      type: String,
      enum: ["active", "pending_review", "suspended"],
      default: "active",
    },
  },
  { timestamps: true }
);

UserSchema.index({ role: 1, accountStatus: 1 });

export const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
