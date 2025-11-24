import jwt from "jsonwebtoken";
import User from "../models/User.js";
import appError from "../errors/appErrors.js";
import catchAsync from "../errors/catchAsync.js";

const authenticateToken = catchAsync(async (req, res, next) => {
  const tokenHeader = req.headers.authorization;

  if (!tokenHeader || !tokenHeader.startsWith("Bearer ")) {
    return next(new appError("Unauthorized", 401));
  }

  const token = tokenHeader.split(" ")[1];

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);

    req.socket = req.io;

    const user = await User.findOne({ username: payload.username });

    if (!user) {
      throw new appError("User niot found", 404);
    }

    // Set req.user with the full user object including role
    req.user = {
      _id: user._id,
      username: user.username,
      role: user.role,
    };

    next();
  } catch (error) {
    return next(
      new appError("authentication invalid", 401)
    );
  }
});

const authorizeRoles = (...roles) => {
  const checkPermission = catchAsync(async (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(new appError("Unauthorized", 403));
    }
    return next();
  });
  return checkPermission;
};

export {
  authenticateToken,
  authorizeRoles,
};
