import User from "../../DB/models/user.model.js";
import HttpError from "../../common/utils/errors/app.errors.js";

interface UpdateProfilePayload {
  firstName?: string;
  lastName?: string;
  age?: number;
  phoneNumber?: string;
  bio?: string;
  isPrivate?: boolean;
}

class UserService {
  healthCheck() {
    return { message: "User service is healthy" };
  }

  async getMyProfile(userId: string) {
    const user = await User.findById(userId).select("-password");
    if (!user) {
      throw new HttpError("User not found", 404);
    }
    return user;
  }

  async getUserById(targetUserId: string, requesterId?: string) {
    const user = await User.findById(targetUserId)
      .select("-password")
      .populate("followers", "firstName lastName fullName profilePicture")
      .populate("following", "firstName lastName fullName profilePicture");

    if (!user) {
      throw new HttpError("User not found", 404);
    }

    const isOwner = requesterId ? user._id.toString() === requesterId : false;
    const isFollower = requesterId
      ? user.followers?.some((follower: any) =>
          (follower?._id ?? follower)?.toString() === requesterId
        )
      : false;

    if (user.isPrivate && !isOwner && !isFollower) {
      return {
        _id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        fullName: user.fullName,
        profilePicture: user.profilePicture,
        bio: user.bio,
        isPrivate: user.isPrivate,
        followersCount: user.followers?.length ?? 0,
        followingCount: user.following?.length ?? 0,
      };
    }

    return user;
  }

  async updateProfile(userId: string, payload: UpdateProfilePayload) {
    const allowedUpdates: Record<string, unknown> = {};

    if (payload.firstName !== undefined) allowedUpdates.firstName = payload.firstName;
    if (payload.lastName !== undefined) allowedUpdates.lastName = payload.lastName;
    if (payload.age !== undefined) allowedUpdates.age = payload.age;
    if (payload.phoneNumber !== undefined) allowedUpdates.phoneNumber = payload.phoneNumber;
    if (payload.bio !== undefined) allowedUpdates.bio = payload.bio;
    if (payload.isPrivate !== undefined) allowedUpdates.isPrivate = payload.isPrivate;

    if (payload.firstName !== undefined || payload.lastName !== undefined) {
      const currentUser = await User.findById(userId).select("firstName lastName");
      if (!currentUser) {
        throw new HttpError("User not found", 404);
      }
      const nextFirst = payload.firstName ?? currentUser.firstName;
      const nextLast = payload.lastName ?? currentUser.lastName;
      allowedUpdates.fullName = `${nextFirst} ${nextLast}`.trim();
    }

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $set: allowedUpdates },
      { new: true, runValidators: true }
    ).select("-password");

    if (!updatedUser) {
      throw new HttpError("User not found", 404);
    }

    return updatedUser;
  }

  async toggleFollow(currentUserId: string, targetUserId: string) {
    if (currentUserId === targetUserId) {
      throw new HttpError("You cannot follow yourself", 400);
    }

    const [currentUser, targetUser] = await Promise.all([
      User.findById(currentUserId).select("following"),
      User.findById(targetUserId).select("followers"),
    ]);

    if (!currentUser || !targetUser) {
      throw new HttpError("User not found", 404);
    }

    const isAlreadyFollowing = currentUser.following?.some(
      (id) => id.toString() === targetUserId
    );

    if (isAlreadyFollowing) {
      await Promise.all([
        User.findByIdAndUpdate(currentUserId, { $pull: { following: targetUserId } }),
        User.findByIdAndUpdate(targetUserId, { $pull: { followers: currentUserId } }),
      ]);

      return { isFollowing: false, message: "Unfollowed successfully" };
    }

    await Promise.all([
      User.findByIdAndUpdate(currentUserId, { $addToSet: { following: targetUserId } }),
      User.findByIdAndUpdate(targetUserId, { $addToSet: { followers: currentUserId } }),
    ]);

    return { isFollowing: true, message: "Followed successfully" };
  }

  async searchUsers(query: string, currentUserId?: string) {
    const trimmed = query.trim();
    if (!trimmed) {
      return [];
    }

    const regex = new RegExp(trimmed, "i");
    const filter: Record<string, unknown> = {
      $or: [
        { firstName: regex },
        { lastName: regex },
        { fullName: regex },
        { email: regex },
      ],
    };

    if (currentUserId) {
      filter._id = { $ne: currentUserId };
    }

    return User.find(filter)
      .select("firstName lastName fullName profilePicture bio isPrivate")
      .limit(20);
  }

  async getSuggestions(currentUserId: string) {
    const currentUser = await User.findById(currentUserId).select("following");
    if (!currentUser) {
      throw new HttpError("User not found", 404);
    }

    const excludedIds = [currentUserId, ...(currentUser.following ?? [])];

    return User.find({ _id: { $nin: excludedIds } })
      .select("firstName lastName fullName profilePicture bio isPrivate")
      .limit(10);
  }
}

export default new UserService();