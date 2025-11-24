import User from "../models/User.js";
import jwt from "jsonwebtoken";
import appError from "../errors/appErrors.js";
import catchAsync from "../errors/catchAsync.js";

const authController = catchAsync(async (req, res, next) => {
  const { username, password, role } = req.body;

  if (!username || !password) {
    return next(new appError("Username and password fields are required", 400));
  }

  //check if the role is valid
  if (role && !["admin", "manager", "driver"].includes(role)) {
    return next(new appError("Invalid role", 400));
  }

  try {
    let user = await User.findOne({ username });

    if (user) {
      // Verify password for existing user
      const isPasswordValid = await user.validatePassword(password);
      if (!isPasswordValid) {
        return next(new appError("Invalid username or password", 401));
      }

      if (user.role !== role) {
        return next(
          new appError("User already exists with a different role", 400)
        );
      }

      const accessToken = user.createAccessToken();
      const refreshToken = user.createRefreshToken();

      return res.status(200).json({
        status: "success",
        message: "User logged in successfully",
        access_token: accessToken,
        refresh_token: refreshToken,
        id: user._id,
      });
    }

    // Create new user with hashed password
    user = new User({ username, role });
    await user.setPasswordHash(password);
    await user.save();
    const accessToken = user.createAccessToken();
    const refreshToken = user.createRefreshToken();

    res.status(200).json({
      status: "success",
      message: "User created successfully",
      access_token: accessToken,
      refresh_token: refreshToken,
      id: user._id,
    });
  } catch (error) {
    console.log(error);
    return next(new appError("Error creating user", 500));
  }
});

//ın case of refresh token
const refreshToken = catchAsync(async (req, res, next) => {
  const { refresh_token } = req.body;

  if (!refresh_token) {
    return next(new appError("Refresh token is required", 400));
  }

  try {
    const payload = jwt.verify(refresh_token, process.env.REFRESH_TOKEN_SECRET);

    const user = await User.findById(payload._id);

    if (!user) {
      return next(new appError("User not found", 404));
    }

    const newAccessToken = user.createAccessToken();
    const newRefreshToken = user.createRefreshToken();

    res.status(200).json({
      status: "success",
      message: "Refresh token refreshed successfully",
      access_token: newAccessToken,
      refresh_token: newRefreshToken,
      id: user._id,
    });
  } catch (error) {
    console.log("error in refresh token", error);
    return next(new appError("Invalid refresh token", 401));
  }
});

export { authController, refreshToken };
