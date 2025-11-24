import appError from "../errors/appErrors.js";

const sendErrorDev = (err, req, res) => {
  const statusCode = err.statusCode || 500;
  const status = err.status || "error";
  const message = err.message || "Internal Server Error";
  const stack = err.stack || "";


  console.log("error in development", err);

  res.status(statusCode).json({
    status,
    message,
    stack,
  });
};

const sendErrorProd = (err, req, res) => {
  const statusCode = err.statusCode || 500;
  const status = err.status || "error";
  const message = err.message || "Internal Server Error";

  if (err.isOperational) {
    return res.status(statusCode).json({
      status,
      message,
    });
  }

  return res.status(500).json({
    status: "error",
    message: "Somthing went wrong",
  });
};

export const globalErrorHandler = (err, req, res, next) => {
  if (err.name === "JsonWebTokenError") {
    err = new appError("Invalid token", 401);
  }

  if (err.name === "TokenExpiredError") {
    err = new appError("Token expired", 401);
  }

  if (process.env.NODE_ENV === "development") {
    return sendErrorDev(err, req, res);
  }

  return sendErrorProd(err, req, res);
};
