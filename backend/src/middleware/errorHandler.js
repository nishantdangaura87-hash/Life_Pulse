export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid JSON in request body" });
  }
  if (err.code === "23505") {
    return res.status(409).json({ message: "Record already exists" });
  }
  if (err.code === "23503") {
    return res.status(409).json({
      message: "Referenced record does not exist or is currently in use",
    });
  }
  if (err.code === "22P02") {
    return res.status(400).json({ message: "Invalid input format" });
  }

  const status = err.status || 500;
  if (status >= 500) {
    console.error(err);
  }

  res.status(status).json({
    message: status < 500 ? err.message : "Something went wrong on the server",
  });
}
